import type { StoreApi } from 'zustand';
import type {
  InspectionForm,
  Device,
  Inspector,
  Unit,
  Area,
  User,
  DeviceHistory,
  FormType,
  FormTypeSettings,
} from '../types/inspection';

/** ---------------- ManagedUser ---------------- */

export type ManagedUser = {
  id: string;
  username: string;
  name: string;
  email: string;
  unit?: string | null;
  unitId: string | null;
  role: string;
  active: number;
  admin: number;
  department?: string | null;
  phone?: string | null;
  mobile?: string | null;
  team?: string | null;
  status?: string | null;
  createDt?: number | null;
  lastModDt?: number | null;
};

/** ---------------- Store interface ---------------- */

export interface InspectionState {
  currentForm: InspectionForm | null;
  forms: InspectionForm[];
  devices: Device[];
  inspectors: Inspector[];
  units: Unit[];
  areas: Area[];
  currentUser: User | null;

  managedUsers: ManagedUser[];
  isLoadingUsers: boolean;
  usersError: string | null;

  selectedUnitId: string | null;

  formsDateRange: {
    startDate: Date;
    endDate: Date;
  };
  hasMoreForms: boolean;
  isLoadingMoreForms: boolean;

  isLoading: boolean;
  error: string | null;

  isLoadingInspectors: boolean;
  inspectorsError: string | null;

  /** true בזמן שחזור הטופס הפעיל אחרי רענון */
  isRestoringForm: boolean;

  getCurrentUser: () => User | null;
  isAdmin: () => boolean;
  isMaster: () => boolean;

  setSelectedUnit: (unitId: string | null) => void;
  getEffectiveUnitId: () => string | null;
  selectUnitAndReload: (unitId: string | null) => Promise<void>;
  initializeApp: () => Promise<void>;

  setCurrentForm: (form: InspectionForm | null) => void;
  restoreCurrentForm: () => Promise<void>;

  addForm: (form: InspectionForm) => Promise<void>;
  updateForm: (form: InspectionForm) => Promise<void>;
  deleteForm: (formId: string) => Promise<void>;
  loadForms: () => Promise<void>;
  loadMoreForms: () => Promise<void>;
  resetFormsDateRange: () => void;
  /** בחירת טווח תאריכים לטפסים בדשבורד, וטעינה מחדש */
  setFormsDateRange: (startDate: Date, endDate: Date) => Promise<void>;

  updateDeviceInForm: (formId: string, device: any) => Promise<void>;
  uninspectDeviceInForm: (formId: string, deviceId: string) => Promise<void>;

  /** includeInactive: גם מכשירים לא פעילים (מסך ניהול מכשירים בלבד) */
  loadDevices: (areaId: string, options?: { includeInactive?: boolean }) => Promise<void>;
  loadDevicesByArea: (areaId: string, options?: { includeInactive?: boolean }) => Promise<void>;
  loadAllDevices: (options?: { includeInactive?: boolean }) => Promise<void>;
  addDevice: (device: Device) => Promise<void>;
  updateDevice: (device: Device) => Promise<void>;
  /** "מחיקה" = העברה ללא פעיל (המכשיר וההיסטוריה שלו נשמרים) */
  deleteDevice: (deviceId: string) => Promise<void>;
  setDeviceActive: (deviceId: string, isActive: boolean) => Promise<void>;

  /* ---------------- Form types ---------------- */
  /** הטפסים שמופיעים ביחידה הפעילה (רק כאלה שיש להם קוד ב-forms/registry) */
  formTypes: FormType[];
  /** false = התשתית עוד לא הופעלה בשרת (סקריפט 004) ומוצג רק הטופס הקיים */
  formTypesFromServer: boolean;
  formTypesLoaded: boolean;
  /** כל הטפסים - למסך ניהול טפסים */
  allFormTypes: FormType[];
  loadFormTypes: () => Promise<void>;
  loadAllFormTypes: () => Promise<void>;
  updateFormTypeSettings: (id: string, settings: FormTypeSettings) => Promise<void>;
  addFormTypeToUnit: (id: string, unitId: string, requireShareable: boolean) => Promise<void>;
  removeFormTypeFromUnit: (id: string, unitId: string) => Promise<void>;
  getDeviceHistory: (deviceId: string) => Promise<DeviceHistory>;
  checkDeviceNumberExists: (
    deviceNumber: string,
    unitId: string,
    excludeDeviceId?: string
  ) => Promise<boolean>;

  loadInspectors: () => Promise<void>;
  addInspector: (
    inspector: Omit<Inspector, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateInspector: (inspector: Inspector) => Promise<void>;
  deleteInspector: (inspectorId: string) => Promise<void>;

  loadUnits: () => Promise<void>;
  addUnit: (
    unit: Omit<Unit, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateUnit: (unit: Unit) => Promise<void>;
  deleteUnit: (unitId: string) => Promise<void>;

  loadAreas: () => Promise<void>;
  addArea: (
    area: Omit<Area, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateArea: (area: Area) => Promise<void>;
  deleteArea: (areaId: string) => Promise<void>;

  loadCurrentUser: () => Promise<void>;
  signIn: (usernameOrEmail: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  signUp: (
    email: string,
    password: string,
    name: string,
    unitId: string
  ) => Promise<void>;

  loadManagedUsers: (args?: {
    unitId?: string | null;
    includeInactive?: boolean;
    search?: string;
    limit?: number;
  }) => Promise<void>;

  addManagedUser: (args: {
    username: string;
    unitId: string;
    role: string;
    active?: boolean;
    admin?: boolean;
    actor?: string;
  }) => Promise<void>;

  updateManagedUser: (
    id: string,
    patch: Partial<{
      username: string;
      name: string;
      email: string;
      unit: string | null;
      unitId: string | null;
      role: string;
      active: number | boolean;
      admin: number | boolean;
      department: string | null;
      phone: string | null;
      mobile: string | null;
      team: string | null;
      status: string | null;
      description: string | null;
    }> & { actor?: string }
  ) => Promise<void>;

  deleteManagedUser: (id: string) => Promise<void>;
}

export type SetState = StoreApi<InspectionState>['setState'];
export type GetState = StoreApi<InspectionState>['getState'];
