import type { UserRole } from '../types/inspection';

/**
 * מקור אמת אחד לתפקידים במערכת.
 * אותה רשימה שנשמרת ב-DB ממסך ניהול המשתמשים.
 */
export const USER_ROLES: UserRole[] = ['master', 'admin', 'inspector', 'viewer'];

/**
 * מנרמל ערך תפקיד שמגיע מהשרת / מ-localStorage.
 * ערך לא מוכר או ריק -> 'viewer' (הרשאה מינימלית, כמו 'user' הישן).
 */
export function normalizeRole(value: unknown): UserRole {
  const role = String(value ?? '').trim().toLowerCase();

  return (USER_ROLES as string[]).includes(role)
    ? (role as UserRole)
    : 'viewer';
}
