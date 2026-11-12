/**
 * Enum ThemePreference (PRD Bagian 8.1, Class 1-2).
 * Nilai = nilai kolom profiles.theme_preference di schema.sql.
 */

export enum ThemePreference {
  Light = 'light',
  Dark = 'dark',
  System = 'system',
}

/** Daftar nilai valid, dipakai zod dan UI. */
export const THEME_PREFERENCE_VALUES = [
  ThemePreference.Light,
  ThemePreference.Dark,
  ThemePreference.System,
] as const;

export type ThemePreferenceValue = (typeof THEME_PREFERENCE_VALUES)[number];

/** Parse string menjadi ThemePreference; null jika tidak valid. */
export function parseThemePreference(value: unknown): ThemePreference | null {
  if (typeof value !== 'string') return null;
  const found = THEME_PREFERENCE_VALUES.find((item) => item === value);
  return found ?? null;
}
