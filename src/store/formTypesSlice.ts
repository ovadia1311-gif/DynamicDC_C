import { api } from '../config/api';
import type { FormType, FormTypeSharedUnit } from '../types/inspection';
import { API } from './apiPaths';
import { errorMessage, asText } from './helpers';
import { FORM_MODULES, DEFAULT_FORM_TYPES } from '../forms/registry';
import type { InspectionState, SetState, GetState } from './storeTypes';

export type FormTypesSliceKeys =
  | 'formTypes'
  | 'formTypesFromServer'
  | 'formTypesLoaded'
  | 'allFormTypes'
  | 'loadFormTypes'
  | 'loadAllFormTypes'
  | 'updateFormTypeSettings'
  | 'addFormTypeToUnit'
  | 'removeFormTypeFromUnit';

/** שיתופים מגיעים מה-SP כ-JSON עם שמות שדות באותיות גדולות (UnitId) - מנרמלים */
const normalizeSharedUnits = (value: unknown): FormTypeSharedUnit[] =>
  (Array.isArray(value) ? value : []).map((u: any) => ({
    unitId: asText(u.unitId ?? u.UnitId) ?? '',
    unitName: asText(u.unitName ?? u.UnitName) ?? '',
    addedBy: asText(u.addedBy ?? u.AddedBy),
    addedAt: asText(u.addedAt ?? u.AddedAt),
  }));

const normalizeFormType = (f: any): FormType => ({
  id: String(f.id),
  code: String(f.code),
  // NULL ב-DB יכול להגיע כ-{} - asText הופך אותו ל-null (אחרת נשלח "[object Object]" כיחידת בעלים)
  name: asText(f.name) ?? '',
  description: asText(f.description),
  ownerUnitId: asText(f.ownerUnitId),
  ownerUnitName: asText(f.ownerUnitName),
  isShareable: !!f.isShareable,
  isForAllUnits: !!f.isForAllUnits,
  isActive: f.isActive === undefined ? true : !!f.isActive,
  sortOrder: Number(f.sortOrder ?? 100),
  accessType: f.accessType ?? undefined,
  sharedUnits: normalizeSharedUnits(f.sharedUnits),
});

export const createFormTypesSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, FormTypesSliceKeys> => ({
  formTypes: DEFAULT_FORM_TYPES,
  formTypesFromServer: false,
  formTypesLoaded: false,
  allFormTypes: [],

  /**
   * הטפסים של היחידה הפעילה.
   * אם השרת לא מחזיר (סקריפט 004 עוד לא רץ / תקלה) - נשארים עם הטופס הקיים בלבד,
   * כך שהמערכת ממשיכה לעבוד בדיוק כמו היום.
   */
  loadFormTypes: async () => {
    const unitId = get().getEffectiveUnitId();

    if (!unitId) {
      set({ formTypes: DEFAULT_FORM_TYPES, formTypesFromServer: false, formTypesLoaded: true });
      return;
    }

    try {
      const { data } = await api.get(API.formTypesForUnit(unitId));
      const list = (Array.isArray(data) ? data : [])
        .map(normalizeFormType)
        .filter((f) => !!FORM_MODULES[f.code]);   // רק טפסים שיש להם קוד באפליקציה

      set({ formTypes: list, formTypesFromServer: true, formTypesLoaded: true });
    } catch {
      set({ formTypes: DEFAULT_FORM_TYPES, formTypesFromServer: false, formTypesLoaded: true });
    }
  },

  loadAllFormTypes: async () => {
    try {
      const { data } = await api.get(API.formTypesAll);
      set({
        allFormTypes: (Array.isArray(data) ? data : []).map(normalizeFormType),
        formTypesFromServer: true,
      });
    } catch (error) {
      set({ allFormTypes: [], formTypesFromServer: false });
      throw error;
    }
  },

  updateFormTypeSettings: async (id, settings) => {
    try {
      await api.put(API.formTypeById(id), settings);
      await Promise.all([get().loadAllFormTypes(), get().loadFormTypes()]);
    } catch (error) {
      set({ error: errorMessage(error) ?? 'Failed to update form type' });
      throw error;
    }
  },

  addFormTypeToUnit: async (id, unitId, requireShareable) => {
    try {
      const user = get().getCurrentUser();
      await api.post(API.formTypeUnit(id, unitId), {
        addedBy: user?.name || user?.email || null,
        requireShareable,
      });
      await Promise.all([get().loadAllFormTypes(), get().loadFormTypes()]);
    } catch (error) {
      set({ error: errorMessage(error) ?? 'Failed to add form type to unit' });
      throw error;
    }
  },

  removeFormTypeFromUnit: async (id, unitId) => {
    try {
      await api.delete(API.formTypeUnit(id, unitId));
      await Promise.all([get().loadAllFormTypes(), get().loadFormTypes()]);
    } catch (error) {
      set({ error: errorMessage(error) ?? 'Failed to remove form type from unit' });
      throw error;
    }
  },
});
