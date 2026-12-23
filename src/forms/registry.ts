import { ClipboardList, type LucideIcon } from 'lucide-react';
import type { FormType } from '../types/inspection';

/**
 * רישום הטפסים שקיימים בקוד.
 * כל טופס חדש מוסיף כאן רשומה אחת: הקוד שלו (זהה ל-FormTypes.Code ב-DB),
 * אייקון, ומסלולי "טופס חדש" ו"דשבורד" שלו.
 * טופס שמופיע ב-DB אבל עוד אין לו קוד כאן - לא מוצג.
 */
export interface FormModule {
  code: string;
  icon: LucideIcon;
  /** צבע הכרטיס במסך בחירת טופס (מחלקות Tailwind) */
  color: string;
  newFormPath: string;
  dashboardPath: string;
}

export const FORM_MODULES: Record<string, FormModule> = {
  'device-inspection': {
    code: 'device-inspection',
    icon: ClipboardList,
    color: 'bg-blue-50 text-blue-600',
    newFormPath: '/new-form',
    dashboardPath: '/management-dashboard?view=forms',
  },
};

export const getFormModule = (code: string | null | undefined): FormModule | undefined =>
  code ? FORM_MODULES[code] : undefined;

/**
 * ברירת מחדל כשתשתית הטפסים עוד לא הופעלה ב-DB (סקריפט 004) או שהשרת לא זמין:
 * רק הטופס הקיים, כמו היום.
 */
export const DEFAULT_FORM_TYPES: FormType[] = [
  {
    id: 'device-inspection',
    code: 'device-inspection',
    name: '',
    isShareable: false,
    isForAllUnits: true,
    isActive: true,
    sortOrder: 10,
    accessType: 'all',
  },
];
