/**
 * CommentService (M5, US-E1).
 * Komentar task: semua anggota boleh menulis; hanya penulis boleh mengubah;
 * hapus oleh penulis atau Owner/Admin (lewat PermissionPolicy).
 * Setelah komentar baru sukses: catat activity dan kirim notifikasi.
 */

import type { CommentRepository } from '@/repositories/interfaces/CommentRepository';
import type { WorkspaceRepository } from '@/repositories/interfaces/WorkspaceRepository';
import type { BoardRepository } from '@/repositories/interfaces/BoardRepository';
import type { BoardColumnRepository } from '@/repositories/interfaces/BoardColumnRepository';
import type { TaskRepository } from '@/repositories/interfaces/TaskRepository';
import type { ProfileRepository } from '@/repositories/interfaces/ProfileRepository';
import type { Comment } from '@/domain/entities/Comment';
import type { TaskCard } from '@/domain/entities/TaskCard';
import type { Board } from '@/domain/entities/Board';
import type { BoardColumn } from '@/domain/entities/BoardColumn';
import { ActivityAction } from '@/domain/enums/ActivityAction';
import { PolicyFactory } from '@/domain/factories/PolicyFactory';
import { DomainValidationError } from '@/domain/DomainValidationError';
import { RepositoryError } from '@/repositories/RepositoryError';
import { ActivityService } from '@/services/ActivityService';
import { NotificationService } from '@/services/NotificationService';
import { ok, fail, type Result } from '@/lib/result';

export interface CommentResponse {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export class CommentService {
  constructor(
    private readonly commentRepository: CommentRepository,
    private readonly workspaceRepository: WorkspaceRepository,
    private readonly boardRepository: BoardRepository,
    private readonly columnRepository: BoardColumnRepository,
    private readonly taskRepository: TaskRepository,
    private readonly profileRepository: ProfileRepository,
    private readonly activityService: ActivityService,
    private readonly notificationService: NotificationService,
  ) {}

  private handleCatch(error: unknown): Result<never> {
    if (error instanceof DomainValidationError) {
      return fail('VALIDATION_ERROR', error.message);
    }
    if (error instanceof RepositoryError) {
      console.error('[service/comment] kegagalan repository:', error.code);
      return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
    }
    console.error('[service/comment] terjadi error:', error instanceof Error ? error.message : error);
    return fail('INTERNAL', 'Terjadi kesalahan pada sistem. Silakan coba lagi.');
  }

  /** Rantai komentar/task -> kolom -> board (kueri datar). */
  private async resolveTask(
    taskId: string,
  ): Promise<{ task: TaskCard; column: BoardColumn; board: Board } | null> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) return null;

    const column = await this.columnRepository.findById(task.columnId);
    if (!column) return null;

    const board = await this.boardRepository.findById(column.boardId);
    if (!board) return null;

    return { task, column, board };
  }

  /** Nama penulis via kueri datar; gagal -> fallback tanpa menggagalkan daftar. */
  private async authorNames(comments: Comment[]): Promise<Map<string, string>> {
    try {
      return await this.profileRepository.listDisplayNames(
        Array.from(new Set(comments.map((comment) => comment.authorId))),
      );
    } catch {
      return new Map();
    }
  }

  private toResponse(comment: Comment, authorName: string): CommentResponse {
    return {
      id: comment.id,
      taskId: comment.taskId,
      authorId: comment.authorId,
      authorName,
      content: comment.content,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    };
  }

  /** Daftar komentar satu task, urut lama -> baru. */
  async list(userId: string, taskId: string): Promise<Result<CommentResponse[]>> {
    try {
      const resolved = await this.resolveTask(taskId);
      if (!resolved) return fail('NOT_FOUND', 'Task tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(resolved.board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const comments = await this.commentRepository.listByTask(taskId);
      const names = await this.authorNames(comments);
      return ok(comments.map((comment) => this.toResponse(comment, names.get(comment.authorId) ?? 'Pengguna')));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Tambah komentar (semua peran), lalu catat activity dan notifikasi. */
  async create(userId: string, taskId: string, content: string): Promise<Result<CommentResponse>> {
    try {
      const resolved = await this.resolveTask(taskId);
      if (!resolved) return fail('NOT_FOUND', 'Task tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(resolved.board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canComment()) return fail('FORBIDDEN', 'Anda tidak berhak berkomentar.');

      const comment = await this.commentRepository.create({ taskId, authorId: userId, content });
      const names = await this.authorNames([comment]);
      const response = this.toResponse(comment, names.get(comment.authorId) ?? 'Pengguna');

      await this.activityService.record(
        userId,
        resolved.board.workspaceId,
        ActivityAction.Commented,
        'task',
        taskId,
        { commentId: comment.id, title: resolved.task.title },
      );
      await this.notificationService.notifyTaskCommented(
        userId,
        resolved.board.workspaceId,
        taskId,
        resolved.task.title,
        [resolved.task.createdBy, resolved.task.assigneeId],
      );

      return ok(response);
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Ubah komentar: hanya penulis (semua peran). */
  async update(userId: string, commentId: string, content: string): Promise<Result<CommentResponse>> {
    try {
      const comment = await this.commentRepository.findById(commentId);
      if (!comment) return fail('NOT_FOUND', 'Komentar tidak ditemukan.');

      const resolved = await this.resolveTask(comment.taskId);
      if (!resolved) return fail('NOT_FOUND', 'Task tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(resolved.board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canEditComment(comment.authorId === userId)) {
        return fail('FORBIDDEN', 'Anda hanya dapat mengubah komentar milik sendiri.');
      }

      comment.changeContent(content);
      const updated = await this.commentRepository.update(comment);
      const names = await this.authorNames([updated]);
      return ok(this.toResponse(updated, names.get(updated.authorId) ?? 'Pengguna'));
    } catch (error) {
      return this.handleCatch(error);
    }
  }

  /** Hapus komentar: penulis sendiri, atau Owner/Admin untuk semua komentar. */
  async delete(userId: string, commentId: string): Promise<Result<null>> {
    try {
      const comment = await this.commentRepository.findById(commentId);
      if (!comment) return fail('NOT_FOUND', 'Komentar tidak ditemukan.');

      const resolved = await this.resolveTask(comment.taskId);
      if (!resolved) return fail('NOT_FOUND', 'Task tidak ditemukan.');

      const member = await this.workspaceRepository.findMember(resolved.board.workspaceId, userId);
      if (!member) return fail('NOT_FOUND', 'Anda bukan anggota workspace ini.');

      const policy = PolicyFactory.forRole(member.role);
      if (!policy.canDeleteComment(comment.authorId === userId)) {
        return fail('FORBIDDEN', 'Anda tidak berhak menghapus komentar ini.');
      }

      const deleted = await this.commentRepository.delete(commentId);
      if (!deleted) return fail('FORBIDDEN', 'Gagal menghapus komentar. Anda tidak memiliki izin.');
      return ok(null);
    } catch (error) {
      return this.handleCatch(error);
    }
  }
}
