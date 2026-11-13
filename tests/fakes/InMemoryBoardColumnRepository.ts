/**
 * Fake in-memory BoardColumnRepository untuk unit test Service (tanpa database).
 */

import type {
  BoardColumnRepository,
  BoardColumnCreateInput,
} from '@/repositories/interfaces/BoardColumnRepository';
import { BoardColumn } from '@/domain/entities/BoardColumn';
import { RepositoryError } from '@/repositories/RepositoryError';

export class InMemoryBoardColumnRepository implements BoardColumnRepository {
  /** Kolom: id -> BoardColumn entity. */
  readonly columns = new Map<string, BoardColumn>();

  failFind = false;
  failCreate = false;
  failUpdate = false;
  failDelete = false;

  async listByBoard(boardId: string): Promise<BoardColumn[]> {
    const result: BoardColumn[] = [];
    for (const column of this.columns.values()) {
      if (column.boardId === boardId) result.push(column);
    }
    result.sort((a, b) => a.position - b.position);
    return result;
  }

  async findById(id: string): Promise<BoardColumn | null> {
    if (this.failFind) throw new RepositoryError('Gagal mencari kolom.');
    return this.columns.get(id) ?? null;
  }

  async create(data: BoardColumnCreateInput): Promise<BoardColumn> {
    if (this.failCreate) throw new RepositoryError('Gagal menambah kolom.');
    const id = `col-${this.columns.size + 1}`;
    const column = new BoardColumn(id, data.boardId, data.name, data.position, data.isDone, new Date().toISOString());
    this.columns.set(id, column);
    return column;
  }

  async update(column: BoardColumn): Promise<BoardColumn> {
    if (this.failUpdate) throw new RepositoryError('Gagal memperbarui kolom.');
    if (!this.columns.has(column.id)) throw new RepositoryError('Kolom tidak ditemukan.');
    this.columns.set(column.id, column);
    return column;
  }

  async delete(id: string): Promise<boolean> {
    if (this.failDelete) throw new RepositoryError('Gagal menghapus kolom.');
    return this.columns.delete(id);
  }

  /** Helper test: seed kolom langsung. */
  seed(column: BoardColumn): BoardColumn {
    this.columns.set(column.id, column);
    return column;
  }
}
