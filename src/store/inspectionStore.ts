import { create } from 'zustand';
import { normalizeRole, readLocalUser, readSelectedUnitId, readActiveFormId } from './helpers';
import type { InspectionState } from './storeTypes';
import { createSessionSlice } from './sessionSlice';
import { createFormsSlice } from './formsSlice';
import { createDevicesSlice } from './devicesSlice';
import { createInspectorsSlice } from './inspectorsSlice';
import { createUnitsSlice } from './unitsSlice';
import { createAreasSlice } from './areasSlice';
import { createAuthSlice } from './authSlice';
import { createUsersSlice } from './usersSlice';
import { createFormTypesSlice } from './formTypesSlice';

export type { ManagedUser, InspectionState } from './storeTypes';

/** ---------------- Store ----------------
 * הקוד חולק לקבצים לפי נושא (*Slice.ts). ה-API של ה-store לא השתנה:
 * הקומפוננטות ממשיכות להשתמש ב-useInspectionStore כרגיל.
 */

const initialUser = readLocalUser();

export const useInspectionStore = create<InspectionState>(
  (set, get) => ({
    currentForm: null,

    forms: [],
    devices: [],
    inspectors: [],
    units: [],
    areas: [],

    currentUser: initialUser,

    managedUsers: [],
    isLoadingUsers: false,
    usersError: null,

    selectedUnitId:
      initialUser &&
      normalizeRole(initialUser.role) === 'master'
        ? readSelectedUnitId()
        : null,

    formsDateRange: {
      startDate: new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1
      ),
      endDate: new Date(),
    },

    hasMoreForms: true,
    isLoadingMoreForms: false,

    isLoading: false,
    error: null,

    isLoadingInspectors: false,
    inspectorsError: null,

    // יש טופס פתוח שנשמר + משתמש מחובר -> המסכים מחכים לשחזור במקום להפנות החוצה
    isRestoringForm: !!initialUser && !!readActiveFormId(),
    ...createSessionSlice(set, get),
    ...createFormsSlice(set, get),
    ...createDevicesSlice(set, get),
    ...createInspectorsSlice(set, get),
    ...createUnitsSlice(set, get),
    ...createAreasSlice(set, get),
    ...createAuthSlice(set, get),
    ...createUsersSlice(set, get),
    ...createFormTypesSlice(set, get),
  })
);
