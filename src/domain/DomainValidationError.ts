/**
 * Kelas galat domain untuk pelanggaran validasi entitas (PRD Bagian 16.2:
 * pengganti pencocokan teks pesan). Service memetakan ini ke VALIDATION_ERROR.
 */

export class DomainValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainValidationError';
  }
}
