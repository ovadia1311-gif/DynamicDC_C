import { normalizeRole, readLocalUser, readSelectedUnitId, writeSelectedUnitId, emptyScopedData, errorMessage } from './helpers';
import type { InspectionState, SetState, GetState } from './storeTypes';

/**
 * מניעת טעינה כפולה של initializeApp:
 * כמה מסכים קוראים לו ב-mount, ו-Login קורא לו ומיד מעביר ל-Dashboard שקורא שוב.
 * קריאות שמגיעות בזמן שטעינה רצה, או תוך INIT_FRESH_MS לאותו משתמש+יחידה, לא טוענות מחדש.
 */
const INIT_FRESH_MS = 30_000;
let initInFlight: Promise<void> | null = null;
let lastInitKey: string | null = null;
let lastInitAt = 0;

/** נקרא בהתחברות/התנתקות/החלפת יחידה, כדי שהטעינה הבאה תתבצע במלואה */
export function resetInitCache() {
  lastInitKey = null;
  lastInitAt = 0;
}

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
      resetInitCache();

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
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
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
      const user = get().getCurrentUser();
      const key = user
        ? [user.id, normalizeRole(user.role), readSelectedUnitId() ?? ''].join('|')
        : null;

      // טעינה כבר רצה (למשל Login ואחריו Dashboard) - מחכים לה ולא מתחילים שוב
      if (initInFlight) {
        return initInFlight;
      }

      // אותו משתמש ואותה יחידה נטענו ממש עכשיו - אין צורך לטעון שוב
      if (
        key &&
        key === lastInitKey &&
        Date.now() - lastInitAt < INIT_FRESH_MS
      ) {
        return;
      }

      initInFlight = (async () => {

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
      } catch (error) {
        set({
          ...emptyScopedData(),
          error:
            errorMessage(error) ??
            'Failed to initialize application',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
      })();

      try {
        await initInFlight;
      } finally {
        initInFlight = null;
      }

      // המפתח מחושב שוב אחרי הטעינה, כי אצל MASTER היחידה הנבחרת נקבעת בתוכה
      const loadedUser = get().currentUser;
      if (key && loadedUser && !get().error) {
        lastInitKey = [
          loadedUser.id,
          normalizeRole(loadedUser.role),
          readSelectedUnitId() ?? '',
        ].join('|');
        lastInitAt = Date.now();
      }
    },
});
