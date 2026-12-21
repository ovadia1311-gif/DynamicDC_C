import { normalizeRole, readLocalUser, readSelectedUnitId, writeSelectedUnitId, emptyScopedData } from './helpers';
import type { InspectionState, SetState, GetState } from './storeTypes';

export type SessionSliceKeys =
  | 'getCurrentUser'
  | 'isAdmin'
  | 'isMaster'
  | 'setSelectedUnit'
  | 'getEffectiveUnitId'
  | 'selectUnitAndReload'
  | 'initializeApp';

export const createSessionSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, SessionSliceKeys> => ({
    /** ---------------- permission helpers ---------------- */

    getCurrentUser: () => {
      const current = get().currentUser;

      if (current) {
        return current;
      }

      const stored = readLocalUser();

      if (stored) {
        set({
          currentUser: stored,
        });
      }

      return stored;
    },

    isAdmin: () => {
      const user = get().getCurrentUser();

      if (!user) return false;

      const role = normalizeRole(user.role);

      return (
        role === 'admin' ||
        role === 'master'
      );
    },

    isMaster: () => {
      const user = get().getCurrentUser();

      return (
        !!user &&
        normalizeRole(user.role) === 'master'
      );
    },

    /**
     * רק MASTER רשאי לשנות selectedUnitId.
     * USER / ADMIN תמיד נעולים ל-currentUser.unitId.
     */
    setSelectedUnit: (unitId) => {
      const user = get().getCurrentUser();

      if (
        !user ||
        normalizeRole(user.role) !== 'master'
      ) {
        return;
      }

      writeSelectedUnitId(unitId);

      set({
        selectedUnitId: unitId,
      });
    },

    /**
     * מקור אמת אחד ליחידה הפעילה.
     *
     * USER  -> user.unitId
     * ADMIN -> user.unitId
     * MASTER -> selectedUnitId
     */
    getEffectiveUnitId: () => {
      const user = get().getCurrentUser();

      if (!user) {
        return null;
      }

      if (
        normalizeRole(user.role) === 'master'
      ) {
        return get().selectedUnitId || null;
      }

      return user.unitId
        ? String(user.unitId)
        : null;
    },

    /**
     * MASTER - החלפת יחידה מלאה.
     *
     * הנתונים הישנים נמחקים לפני תחילת הטעינה,
     * כדי שלא יוצגו לרגע נתונים מהיחידה הקודמת.
     */
    selectUnitAndReload: async (unitId) => {
      const user = get().getCurrentUser();

      if (
        !user ||
        normalizeRole(user.role) !== 'master'
      ) {
        return;
      }

      if (!unitId) {
        writeSelectedUnitId(null);

        set({
          selectedUnitId: null,
          ...emptyScopedData(),
          error: 'יש לבחור יחידה',
        });

        return;
      }

      const unitExists = get().units.some(
        (unit) =>
          String(unit.id) === String(unitId)
      );

      if (!unitExists) {
        set({
          error:
            'היחידה שנבחרה אינה קיימת',
        });

        return;
      }

      writeSelectedUnitId(String(unitId));

      set({
        selectedUnitId: String(unitId),
        ...emptyScopedData(),

        formsDateRange: {
          startDate: new Date(
            new Date().getFullYear(),
            new Date().getMonth(),
            1
          ),
          endDate: new Date(),
        },

        hasMoreForms: true,
        isLoading: true,
        error: null,
        inspectorsError: null,
        usersError: null,
      });

      try {
        /**
         * Areas נטענים ראשונים כי מכשירים/טפסים
         * יכולים להיות משויכים ליחידה דרך areaId.
         */
        await get().loadAreas();

        await Promise.all([
          get().loadInspectors(),
          get().loadForms(),
        ]);

        await get().loadAllDevices();

        await get().loadManagedUsers({
          unitId: String(unitId),
        });
      } catch (error: any) {
        set({
          error:
            error?.message ??
            'Failed to reload data after unit change',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    /**
     * טעינה ראשונית אחרי Login / Refresh.
     *
     * USER / ADMIN:
     * היחידה נקבעת אך ורק מהמשתמש.
     *
     * MASTER:
     * נשמרת היחידה האחרונה אם היא עדיין קיימת,
     * אחרת נבחרת היחידה הראשונה.
     */
    initializeApp: async () => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const user = get().getCurrentUser();

        if (!user) {
          set({
            units: [],
            ...emptyScopedData(),
          });

          return;
        }

        const role = normalizeRole(user.role);

        await get().loadUnits();

        let effectiveUnitId: string | null = null;

        if (role === 'master') {
          const persisted =
            readSelectedUnitId();

          const persistedIsValid =
            !!persisted &&
            get().units.some(
              (unit) =>
                String(unit.id) ===
                String(persisted)
            );

          effectiveUnitId =
            persistedIsValid
              ? String(persisted)
              : get().units.length > 0
              ? String(get().units[0].id)
              : null;

          writeSelectedUnitId(
            effectiveUnitId
          );

          set({
            selectedUnitId:
              effectiveUnitId,
          });
        } else {
          /**
           * חשוב במחשב משותף:
           * selection של Master קודם לא משפיע על user/admin.
           */
          writeSelectedUnitId(null);

          set({
            selectedUnitId: null,
          });

          effectiveUnitId = user.unitId
            ? String(user.unitId)
            : null;
        }

        /**
         * FAIL CLOSED:
         * אין unitId = אין מידע.
         * לעולם לא מפרשים unitId חסר כ-"הבא הכול".
         */
        if (!effectiveUnitId) {
          set({
            ...emptyScopedData(),
            error:
              'למשתמש לא משויכת יחידה תקינה',
          });

          return;
        }

        set({
          ...emptyScopedData(),
        });

        await get().loadAreas();

        await Promise.all([
          get().loadInspectors(),
          get().loadForms(),
        ]);

        await get().loadAllDevices();

        if (role === 'master') {
          await get().loadManagedUsers({
            unitId: effectiveUnitId,
          });
        }
      } catch (error: any) {
        set({
          ...emptyScopedData(),
          error:
            error?.message ??
            'Failed to initialize application',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },
});
