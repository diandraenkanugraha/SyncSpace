/**
 * SupabaseBaseRepository<T> (PRD Bagian 8.1, Class 5, abstract).
 * Dibuat seminimal mungkin untuk M1: hanya menyimpan client Supabase
 * milik pengguna (RLS berlaku). Turunan menambahkan query sendiri.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

export abstract class SupabaseBaseRepository<T> {
  protected readonly supabase: SupabaseClient;

  /** Phantom member agar generics T terpakai (tipe entitas yang dikelola). */
  declare protected readonly entityType?: T;

  constructor(supabase: SupabaseClient) {
    this.supabase = supabase;
  }
}
