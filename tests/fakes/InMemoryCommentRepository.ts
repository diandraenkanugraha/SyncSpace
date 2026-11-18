/**
 * Fake in-memory CommentRepository untuk unit test Service (tanpa database).
 */

import type {
  CommentRepository,
  CommentCreateInput,
} from '@/repositories/interfaces/CommentRepository';
import { Comment } from '@/domain/entities/Comment';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryCommentRepository implements CommentRepository {
  /** Komentar: id -> Comment entity. */
  readonly comments = new Map<string, Comment>();

  failFind = false;
  failList = false;
  failCreate = false;
  failUpdate = false;
  failDelete = false;

  async findById(id: string): Promise<Comment | null> {
    if (this.failFind) throw new RepositoryError('Gagal mencari komentar.');
    return this.comments.get(id) ?? null;
  }

  async listByTask(taskId: string): Promise<Comment[]> {
    if (this.failList) throw new RepositoryError('Gagal mengambil komentar.');
    const result: Comment[] = [];
    for (const comment of this.comments.values()) {
      if (comment.taskId === taskId) result.push(comment);
    }
    result.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return result;
  }

  async create(data: CommentCreateInput): Promise<Comment> {
    if (this.failCreate) throw new RepositoryError('Gagal menambah komentar.');
    const id = `comment-${this.comments.size + 1}`;
    const now = new Date(1700000000000 + this.comments.size * 1000).toISOString();
    const comment = new Comment(id, data.taskId, data.authorId, data.content, now, now);
    this.comments.set(id, comment);
    return comment;
  }

  async update(comment: Comment): Promise<Comment> {
    if (this.failUpdate) throw new RepositoryError('Gagal memperbarui komentar.');
    if (!this.comments.has(comment.id)) throw new RepositoryError('Komentar tidak ditemukan.');
    this.comments.set(comment.id, comment);
    return comment;
  }

  async delete(id: string): Promise<boolean> {
    if (this.failDelete) throw new RepositoryError('Gagal menghapus komentar.');
    return this.comments.delete(id);
  }

  /** Helper test: seed komentar langsung. */
  seed(comment: Comment): Comment {
    this.comments.set(comment.id, comment);
    return comment;
  }
}
