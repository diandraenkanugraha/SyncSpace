/**
 * Fake in-memory LabelRepository untuk unit test Service (tanpa database).
 */

import type { LabelRepository, LabelCreateInput } from '@/repositories/interfaces/LabelRepository';
import { Label } from '@/domain/entities/Label';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryLabelRepository implements LabelRepository {
  /** Label: id -> Label entity. */
  readonly labels = new Map<string, Label>();

  failFind = false;
  failCreate = false;
  failUpdate = false;
  failDelete = false;

  async listByWorkspace(workspaceId: string): Promise<Label[]> {
    const result: Label[] = [];
    for (const label of this.labels.values()) {
      if (label.workspaceId === workspaceId) result.push(label);
    }
    result.sort((a, b) => a.name.localeCompare(b.name));
    return result;
  }

  async findById(id: string): Promise<Label | null> {
    if (this.failFind) throw new RepositoryError('Gagal mencari label.');
    return this.labels.get(id) ?? null;
  }

  async create(data: LabelCreateInput): Promise<Label> {
    if (this.failCreate) throw new RepositoryError('Gagal membuat label.');
    // Simulasi constraint unique(workspace_id, name): kode 23505.
    for (const label of this.labels.values()) {
      if (label.workspaceId === data.workspaceId && label.name.toLowerCase() === data.name.toLowerCase()) {
        throw new RepositoryError('Nama label sudah dipakai.', '23505');
      }
    }
    const id = `label-${this.labels.size + 1}`;
    const label = new Label(id, data.workspaceId, data.name, data.color, new Date().toISOString());
    this.labels.set(id, label);
    return label;
  }

  async update(label: Label): Promise<Label> {
    if (this.failUpdate) throw new RepositoryError('Gagal memperbarui label.');
    if (!this.labels.has(label.id)) throw new RepositoryError('Label tidak ditemukan.');
    // Simulasi constraint unique(workspace_id, name): kode 23505.
    for (const other of this.labels.values()) {
      if (other.id !== label.id
        && other.workspaceId === label.workspaceId
        && other.name.toLowerCase() === label.name.toLowerCase()) {
        throw new RepositoryError('Nama label sudah dipakai.', '23505');
      }
    }
    this.labels.set(label.id, label);
    return label;
  }

  async delete(id: string): Promise<boolean> {
    if (this.failDelete) throw new RepositoryError('Gagal menghapus label.');
    return this.labels.delete(id);
  }

  /** Helper test: seed label langsung. */
  seed(label: Label): Label {
    this.labels.set(label.id, label);
    return label;
  }
}
