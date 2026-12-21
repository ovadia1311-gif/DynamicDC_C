import { api } from '../config/api';
import { API } from './apiPaths';
import { normalizeRole, readLocalUser, writeLocalUser, clearLocalUser, readSelectedUnitId, writeSelectedUnitId, parseMaybeStringJson, normalizeIsValid, userFromAdPayload, emptyScopedData, writeActiveFormId } from './helpers';
import { resetInitCache } from './sessionSlice';
import type { InspectionState, SetState, GetState } from './storeTypes';

export type AuthSliceKeys =
  | 'loadCurrentUser'
  | 'signIn'
  | 'signUp'
  | 'signOut';

export const createAuthSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, AuthSliceKeys> => ({
    /** ---------------- Auth ---------------- */

    loadCurrentUser: async () => {
      const user = readLocalUser();

      if (!user) {
        writeSelectedUnitId(null);

        set({
          currentUser: null,
          selectedUnitId: null,
          units: [],
          ...emptyScopedData(),
        });

        return;
      }

      const isMaster =
        normalizeRole(user.role) ===
        'master';

      if (!isMaster) {
        writeSelectedUnitId(null);
      }

      set({
        currentUser: user,
        selectedUnitId: isMaster
          ? readSelectedUnitId()
          : null,
      });
    },

    signIn: async (
      usernameOrEmail,
      password
    ) => {
      resetInitCache();

      const response = await api.post(
        API.auth.adLogin,
        {
          Username: usernameOrEmail,
          Password: password,
        }
      );

      const payload =
        parseMaybeStringJson<any>(
          response.data
        );

      if (
        !payload ||
        !normalizeIsValid(
          payload.isValid
        )
      ) {
        throw new Error(
          'Invalid username or password'
        );
      }

      const user =
        userFromAdPayload(
          payload,
          usernameOrEmail,
          usernameOrEmail
        );

      writeLocalUser(
        user,
        60 * 60 * 24
      );

      writeActiveFormId(null);

      const isMaster =
        normalizeRole(user.role) ===
        'master';

      if (!isMaster) {
        writeSelectedUnitId(null);
      }

      /**
       * מחשב משותף:
       * מידע של המשתמש הקודם נמחק מיד.
       */
      set({
        currentUser: user,
        selectedUnitId: isMaster
          ? readSelectedUnitId()
          : null,
        units: [],
        ...emptyScopedData(),
        error: null,
        inspectorsError: null,
        usersError: null,
      });
    },

    signUp: async (
      email,
      _password,
      name,
      unitId
    ) => {
      resetInitCache();

      const response = await api.post(
        API.auth.adLogin,
        {
          Username: email,
          Password: 'check',
        }
      );

      const payload =
        parseMaybeStringJson<any>(
          response.data
        );

      if (
        !payload ||
        !normalizeIsValid(
          payload.isValid
        )
      ) {
        throw new Error(
          'User not found in AD'
        );
      }

      const user =
        userFromAdPayload(
          payload,
          email,
          email,
          name,
          unitId
        );

      writeLocalUser(
        user,
        60 * 60 * 24
      );

      writeActiveFormId(null);

      writeSelectedUnitId(null);

      set({
        currentUser: user,
        selectedUnitId: null,
        units: [],
        ...emptyScopedData(),
      });
    },

    signOut: async () => {
      resetInitCache();
      writeActiveFormId(null);

      clearLocalUser();
      writeSelectedUnitId(null);

      set({
        currentUser: null,
        selectedUnitId: null,
        units: [],
        ...emptyScopedData(),

        error: null,
        inspectorsError: null,
        usersError: null,

        hasMoreForms: true,
      });
    },
});
