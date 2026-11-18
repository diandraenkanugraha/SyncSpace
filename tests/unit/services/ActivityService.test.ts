/**
 * Unit test ActivityService (M5, US-E2): record menelan galat,
 * list hanya anggota dan memakai nama aktor.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ActivityService } from '@/services/ActivityService';
import { InMemoryActivityLogRepository } from '../../fakes/InMemoryActivityLogRepository';
import { InMemoryWorkspaceRepository } from '../../fakes/InMemoryWorkspaceRepository';
import { InMemoryProfileRepository } from '../../fakes/InMemoryProfileRepository';
import { Workspace } from '@/domain/entities/Workspace';
import { WorkspaceMember } from '@/domain/entities/WorkspaceMember';
import { WorkspaceType } from '@/domain/enums/WorkspaceType';
import { MemberRole } from '@/domain/enums/MemberRole';
import { ActivityAction } from '@/domain/enums/ActivityAction';
import { ThemePreference } from '@/domain/enums/ThemePreference';

const NOW = '2026-11-15T00:00:00Z';
const WS_ID = 'ws-1';

let activityRepo: InMemoryActivityLogRepository;
let wsRepo: InMemoryWorkspaceRepository;
let profileRepo: InMemoryProfileRepository;
let service: ActivityService;

beforeEach(() => {
  activityRepo = new InMemoryActivityLogRepository();
  wsRepo = new InMemoryWorkspaceRepository();
  profileRepo = new InMemoryProfileRepository();
  wsRepo.seed(new Workspace(WS_ID, 'owner-1', 'Workspace', null, WorkspaceType.Group, NOW, NOW));
  wsRepo.seedMember(WS_ID, new WorkspaceMember('owner-1', 'Owner', 'owner@test.com', MemberRole.Owner, NOW));
  wsRepo.seedMember(WS_ID, new WorkspaceMember('member-1', 'Member', 'member@test.com', MemberRole.Member, NOW));
  profileRepo.seed({ id: 'owner-1', email: 'owner@test.com', displayName: 'Budi', themePreference: ThemePreference.System, avatarUrl: null, createdAt: NOW });
  service = new ActivityService(activityRepo, wsRepo, profileRepo);
});

describe('ActivityService.record()', () => {
  it('mencatat activity', async () => {
    await service.record('owner-1', WS_ID, ActivityAction.Created, 'task', 't-1', { title: 'A' });
    expect(activityRepo.added).toHaveLength(1);
    expect(activityRepo.logs[0].action).toBe(ActivityAction.Created);
  });

  it('kegagalan repository ditelan (tidak melempar)', async () => {
    activityRepo.failAdd = true;
    await expect(
      service.record('owner-1', WS_ID, ActivityAction.Created, 'task', 't-1'),
    ).resolves.toBeUndefined();
  });
});

describe('ActivityService.list()', () => {
  it('anggota: terbaru dulu + nama aktor', async () => {
    await service.record('owner-1', WS_ID, ActivityAction.Created, 'task', 't-1', { title: 'A' });
    await service.record('owner-1', WS_ID, ActivityAction.Updated, 'task', 't-1', { title: 'B' });

    const result = await service.list('member-1', WS_ID);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toHaveLength(2);
      expect(result.data[0].action).toBe(ActivityAction.Updated);
      expect(result.data[0].actorName).toBe('Budi');
    }
  });

  it('non-anggota -> NOT_FOUND', async () => {
    const result = await service.list('orang-lain', WS_ID);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('NOT_FOUND');
  });

  it('repository gagal -> INTERNAL', async () => {
    activityRepo.failList = true;
    const result = await service.list('member-1', WS_ID);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INTERNAL');
  });
});
