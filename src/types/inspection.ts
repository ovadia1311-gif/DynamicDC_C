
export type Shift = 'morning' | 'afternoon' | 'evening';
export type InspectionType = 'routine' | 'maintenance' | 'repair';
export type BACheck = 'red' | 'yellow' | 'green';
export type InspectorRole = 'inspector' | 'manager';
export type UserRole = 'inspector' | 'admin' | 'master' | 'viewer';

export interface Unit {
  id: string;
  name: string;
  code: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Area {
  id: string;
  unitId: string;
  name: string;
  code: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Inspector {
  id: string;
  name: string;
  role: InspectorRole;
  unitId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  email: string;
  name: string;
  unitId: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface Device {
  id: string;
  deviceNumber: string;
  location: string;
  baCheck: BACheck;
  managerNotes: string;
  areaId: string;
  unitId: string;
  lastInspected?: Date;
  /** false = לא פעיל (לא מופיע בסריקה ובטופס חדש). חסר = פעיל */
  isActive?: boolean;
}

/** היסטוריית מכשיר כפי שמגיעה מ-GET Device/devices/{id}/history */
export interface DeviceHistoryChange {
  id: string;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  changedBy: string | null;
  changedAt: string;
}

export interface DeviceHistoryInspection {
  formId: string;
  inspectionType: string | null;
  notes: string | null;
  inspectedAt: string;
  inspectorName: string | null;
  shift: string | null;
  formStartTime: string | null;
  formEndTime: string | null;
  formAreaName: string | null;
}

/** סוג טופס (FormTypes ב-DB) */
export interface FormTypeSharedUnit {
  unitId: string;
  unitName: string;
  addedBy?: string | null;
  addedAt?: string | null;
}

export interface FormType {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  ownerUnitId?: string | null;
  ownerUnitName?: string | null;
  isShareable: boolean;
  isForAllUnits: boolean;
  isActive?: boolean;
  sortOrder: number;
  /** איך הטופס זמין ביחידה: לכל היחידות / היחידה הבעלים / משותף */
  accessType?: 'all' | 'owner' | 'shared';
  sharedUnits?: FormTypeSharedUnit[];
}

export interface FormTypeSettings {
  name: string;
  ownerUnitId: string | null;
  isShareable: boolean;
  isForAllUnits: boolean;
  isActive: boolean;
}

export interface DeviceHistory {
  device: {
    id: string;
    deviceNumber: string;
    location: string | null;
    baCheck: string | null;
    areaName: string | null;
    isActive: boolean;
    createdAt: string;
  };
  changes: DeviceHistoryChange[];
  inspections: DeviceHistoryInspection[];
}

export interface InspectionForm {
  id: string;
  shift: Shift;
  inspectorName: string;
  areaId: string;
  unitId: string;
  startTime: Date;
  endTime?: Date;
  devices: InspectedDevice[];
  expectedDeviceCount: number;
}

export interface InspectedDevice extends Device {
  inspectionType: InspectionType;
  notes?: string;
  inspectedAt: Date;
}
