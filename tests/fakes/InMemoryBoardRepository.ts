/**
 * Fake in-memory BoardRepository untuk unit test Service (tanpa database).
 */

import type { BoardRepository, BoardCreateInput } from '@/repositories/interfaces/BoardRepository';
import { Board } from '@/domain/entities/Board';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryBoardRepository implements BoardRepository {
  /** Board: id -> Board entity. */
  readonly boards = new Map<string, Board>();

  failFind = false;
  failCreate = false;
  failUpdate = false;
  failDelete = false;

  async listByWorkspace(workspaceId: string): Promise<Board[]> {
    const result: Board[] = [];
    for (const board of this.boards.values()) {
      if (board.workspaceId === workspaceId) result.push(board);
    }
    return result;
  }

  async findById(id: string): Promise<Board | null> {
    if (this.failFind) throw new RepositoryError('Gagal mencari board.');
    return this.boards.get(id) ?? null;
  }

  async create(data: BoardCreateInput): Promise<Board> {
    if (this.failCreate) throw new RepositoryError('Gagal membuat board.');
    const id = `board-${this.boards.size + 1}`;
    const now = new Date().toISOString();
    const board = new Board(id, data.workspaceId, data.createdBy, data.name, data.description, now, now);
    this.boards.set(id, board);
    return board;
  }

  async update(board: Board): Promise<Board> {
    if (this.failUpdate) throw new RepositoryError('Gagal memperbarui board.');
    if (!this.boards.has(board.id)) throw new RepositoryError('Board tidak ditemukan.');
    this.boards.set(board.id, board);
    return board;
  }

  async delete(id: string): Promise<boolean> {
    if (this.failDelete) throw new RepositoryError('Gagal menghapus board.');
    return this.boards.delete(id);
  }

  /** Helper test: seed board langsung. */
  seed(board: Board): Board {
    this.boards.set(board.id, board);
    return board;
  }
}
