import { normalizeRole } from '../utils/roles';
import type {
  InspectionForm,
  Device,
  Inspector,
  Area,
  User,
} from '../types/inspection';
import type { ManagedUser } from './storeTypes';

/** ---------------- localStorage ---------------- */

export const LS_KEY = 'isAuth';
export const LS_VALIDITY_KEY = 'validity';
export const LS_SELECTED_UNIT_KEY = 'selectedUnitId';

export function safeParse<T = any>(raw: string | null): T | null {
  if (!raw) return null;

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export { normalizeRole };

export function readLocalUser(): User | null {
  const wrapper = safeParse<any>(localStorage.getItem(LS_KEY));
  const validity = Number(localStorage.getItem(LS_VALIDITY_KEY) || 0);
  const now = Math.floor(Date.now() / 1000);

  if (!wrapper?.user__ || !validity || now > validity) {
    return null;
  }

  const u = wrapper.user__;

  return {
    id: String(u.id ?? u.Id ?? ''),
    email: String(u.email ?? u.Email ?? ''),
    name: String(u.name ?? u.Name ?? ''),
    unitId: String(u.unitId ?? u.UnitId ?? ''),
    role: normalizeRole(u.role ?? u.Role),
    createdAt: u.createdAt ? new Date(u.createdAt) : new Date(),
    updatedAt: u.updatedAt ? new Date(u.updatedAt) : new Date(),
  };
}

export function writeLocalUser(user: User, validitySeconds: number) {
  const now = Math.floor(Date.now() / 1000);

  localStorage.setItem(
    LS_KEY,
    JSON.stringify({
      user__: user,
    })
  );

  localStorage.setItem(
    LS_VALIDITY_KEY,
    String(now + validitySeconds)
  );
}

export function clearLocalUser() {
  localStorage.removeItem(LS_KEY);
  localStorage.removeItem(LS_VALIDITY_KEY);
}

export function readSelectedUnitId(): string | null {
  const value = localStorage.getItem(LS_SELECTED_UNIT_KEY);

  return value && value !== 'null'
    ? value
    : null;
}

export function writeSelectedUnitId(unitId: string | null) {
  if (!unitId) {
    localStorage.removeItem(LS_SELECTED_UNIT_KEY);
    return;
  }

  localStorage.setItem(
    LS_SELECTED_UNIT_KEY,
    String(unitId)
  );
}

/** ---------------- helpers ---------------- */

export function parseMaybeStringJson<T = any>(data: unknown): T | null {
  try {
    if (typeof data === 'string') {
      return JSON.parse(data) as T;
    }

    if (data && typeof data === 'object') {
      return data as T;
    }

    return null;
  } catch {
    return null;
  }
}

export function normalizeIsValid(value: any): boolean {
  if (typeof value === 'boolean') return value;

  if (typeof value === 'number') {
    return value !== 0;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();

    return (
      normalized === 'true' ||
      normalized === '1' ||
      normalized === 'yes'
    );
  }

  return false;
}

export function trimRole(value: any): string {
  return typeof value === 'string'
    ? value.trim()
    : value ?? '';
}

export function userFromAdPayload(
  payload: any,
  fallbackId: string,
  fallbackEmail: string,
  nameOverride?: string,
  unitIdOverride?: string
): User {
  const fullName =
    nameOverride ||
    payload?.name ||
    payload?.Name ||
    `${payload?.first_english_name ?? ''} ${
      payload?.last_english_name ?? ''
    }`.trim();

  return {
    id: String(
      payload?.employeenumber ||
        payload?.contact_num ||
        payload?.id ||
        payload?.Id ||
        payload?.email ||
        fallbackId
    ),
    email:
      payload?.mail ||
      payload?.email ||
      payload?.Email ||
      fallbackEmail,
    name: fullName || fallbackEmail,
    unitId: String(
      unitIdOverride ||
        payload?.unitId ||
        payload?.UnitId ||
        ''
    ),
    role: normalizeRole(payload?.role ?? payload?.Role),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

export function mapManagedUser(row: any): ManagedUser {
  return {
    id: String(row.id ?? row.Id ?? ''),
    username: String(row.username ?? row.Username ?? ''),
    name: String(row.name ?? row.Name ?? ''),
    email: String(row.email ?? row.Email ?? ''),
    unit: row.unit ?? row.Unit ?? null,
    unitId:
      row.UnitId != null
        ? String(row.UnitId)
        : row.unitId != null
        ? String(row.unitId)
        : null,
    role: trimRole(row.Role ?? row.role),
    active: Number(row.active ?? row.Active ?? 0),
    admin: Number(row.admin ?? row.Admin ?? 0),
    department: row.department ?? row.Department ?? null,
    phone: row.phone ?? row.Phone ?? null,
    mobile: row.mobile ?? row.Mobile ?? null,
    team: row.team ?? row.Team ?? null,
    status: row.status ?? row.Status ?? null,
    createDt:
      row.create_dt != null
        ? Number(row.create_dt)
        : row.createDt != null
        ? Number(row.createDt)
        : null,
    lastModDt:
      row.last_mod_dt != null
        ? Number(row.last_mod_dt)
        : row.lastModDt != null
        ? Number(row.lastModDt)
        : null,
  };
}

export function getItemUnitId(item: any): string | null {
  const value =
    item?.unitId ??
    item?.UnitId ??
    item?.unitID ??
    item?.UnitID ??
    item?.unit?.id ??
    item?.Unit?.Id ??
    item?.area?.unitId ??
    item?.Area?.UnitId;

  if (
    value === undefined ||
    value === null ||
    value === ''
  ) {
    return null;
  }

  return String(value);
}

export function getItemAreaId(item: any): string | null {
  const value =
    item?.areaId ??
    item?.AreaId ??
    item?.area?.id ??
    item?.Area?.Id;

  if (
    value === undefined ||
    value === null ||
    value === ''
  ) {
    return null;
  }

  return String(value);
}

/**
 * Client-side defense in depth.
 *
 * אם אפשר לזהות unitId ישירות - בודקים אותו.
 * אחרת בודקים את ה-areaId מול רשימת האזורים שכבר נטענה ליחידה.
 *
 * אם אי אפשר להוכיח שהרשומה שייכת ליחידה - לא מציגים אותה.
 */
export function belongsToUnit(
  item: any,
  unitId: string,
  areas: Area[]
): boolean {
  const directUnitId = getItemUnitId(item);

  if (directUnitId) {
    return directUnitId === String(unitId);
  }

  const areaId = getItemAreaId(item);

  if (areaId) {
    return areas.some(
      (area) =>
        String(area.id) === areaId &&
        String(area.unitId) === String(unitId)
    );
  }

  return false;
}

export function emptyScopedData() {
  return {
    currentForm: null,
    forms: [] as InspectionForm[],
    devices: [] as Device[],
    inspectors: [] as Inspector[],
    areas: [] as Area[],
    managedUsers: [] as ManagedUser[],
  };
}

/** מחזיר את הודעת השגיאה (אם יש) מתוך שגיאה שנתפסה ב-catch */
export function errorMessage(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    return typeof message === 'string' ? message : undefined;
  }

  return undefined;
}

/** ---------------- טופס פעיל (שחזור אחרי רענון / שינה של הטלפון) ---------------- */

const LS_ACTIVE_FORM_KEY = 'activeFormId';

export function readActiveFormId(): string | null {
  return localStorage.getItem(LS_ACTIVE_FORM_KEY) || null;
}

export function writeActiveFormId(formId: string | null) {
  if (formId) {
    localStorage.setItem(LS_ACTIVE_FORM_KEY, formId);
  } else {
    localStorage.removeItem(LS_ACTIVE_FORM_KEY);
  }
}

/**
 * סוף הטווח בפועל לשליפת טפסים: טווח שמגיע עד היום ("החודש", "3 חודשים" וכו')
 * נשלף תמיד עד סוף היום הנוכחי - כדי שטופס שנוצר אחרי טעינת האפליקציה יופיע.
 * טווח מותאם שהסתיים בעבר נשאר כמו שהוא.
 */
export function effectiveFormsEndDate(endDate: Date): Date {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  if (endDate.getTime() < startOfToday.getTime()) {
    return endDate;
  }

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return endOfToday;
}

/**
 * ערך טקסט מתשובת השרת: מחרוזת/מספר נשמרים, כל דבר אחר (null, {} שמגיע מ-NULL ב-DB) -> null.
 */
export function asText(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return null;
}
