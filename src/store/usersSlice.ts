import { api } from '../config/api';
import { API } from './apiPaths';
import { normalizeRole, parseMaybeStringJson, normalizeIsValid, mapManagedUser, errorMessage } from './helpers';
import type { InspectionState, SetState, GetState } from './storeTypes';

export type UsersSliceKeys =
  | 'loadManagedUsers'
  | 'addManagedUser'
  | 'updateManagedUser'
  | 'deleteManagedUser';

export const createUsersSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, UsersSliceKeys> => ({
    /** ---------------- Master Users ---------------- */

    loadManagedUsers: async (
      args
    ) => {
      const currentUser =
        get().getCurrentUser();

      if (
        !currentUser ||
        normalizeRole(
          currentUser.role
        ) !== 'master'
      ) {
        set({
          managedUsers: [],
          usersError: 'Forbidden',
        });

        return;
      }

      const unitId =
        args?.unitId ??
        get().getEffectiveUnitId();

      if (!unitId) {
        set({
          managedUsers: [],
          usersError: null,
        });

        return;
      }

      const {
        includeInactive = false,
        search,
        limit,
      } = args || {};

      set({
        isLoadingUsers: true,
        usersError: null,
      });

      try {
        const params: any = {
          unitId: String(unitId),
        };

        if (includeInactive) {
          params.includeInactive = true;
        }

        if (search) {
          params.search = search;
        }

        if (limit) {
          params.limit = limit;
        }

        const { data } = await api.get(
          API.masterUsers,
          {
            params,
          }
        );

        const users =
          (
            Array.isArray(data)
              ? data
              : []
          )
            .map(mapManagedUser)
            .filter(
              (user) =>
                String(
                  user.unitId ?? ''
                ) ===
                String(unitId)
            );

        set({
          managedUsers: users,
        });
      } catch (error) {
        set({
          managedUsers: [],
          usersError:
            errorMessage(error) ??
            'Failed to load users',
        });
      } finally {
        set({
          isLoadingUsers: false,
        });
      }
    },

    addManagedUser: async (
      args
    ) => {
      const currentUser =
        get().getCurrentUser();

      if (
        !currentUser ||
        normalizeRole(
          currentUser.role
        ) !== 'master'
      ) {
        set({
          usersError: 'Forbidden',
        });

        return;
      }

      const {
        username,
        unitId,
        role,
      } = args;

      const active =
        args.active ?? true;

      const admin =
        args.admin ?? false;

      if (!username) {
        set({
          usersError:
            'Username is required',
        });

        return;
      }

      if (!unitId) {
        set({
          usersError:
            'UnitId is required',
        });

        return;
      }

      if (!role) {
        set({
          usersError:
            'Role is required',
        });

        return;
      }

      set({
        isLoadingUsers: true,
        usersError: null,
      });

      try {
        const authResponse =
          await api.post(
            API.auth.adLogin,
            {
              Username: username,
              Password: 'check',
            }
          );

        const payload =
          parseMaybeStringJson<any>(
            authResponse.data
          );

        if (
          !payload ||
          !normalizeIsValid(
            payload.isValid
          )
        ) {
          throw new Error(
            'User not found in organization directory'
          );
        }

        const fullName =
          payload.name ||
          payload.Name ||
          `${
            payload.first_english_name ??
            ''
          } ${
            payload.last_english_name ??
            ''
          }`.trim() ||
          username;

        const email =
          payload.mail ||
          payload.email ||
          payload.Email;

        if (!email) {
          throw new Error(
            'Email missing for this user in directory'
          );
        }

        const unitName =
          get().units.find(
            (unit) =>
              String(unit.id) ===
              String(unitId)
          )?.name || null;

        const id =
          payload.employeenumber ||
          payload.contact_num ||
          payload.id ||
          payload.Id ||
          payload.email ||
          crypto.randomUUID();

        const apiPayload = {
          Id: id,
          Username: username,
          Name: fullName,
          Email: email,
          Unit: unitName,
          UnitId: unitId,
          Role: role,
          Active: active ? 1 : 0,
          Admin: admin ? 1 : 0,
          Department:
            payload.department ??
            null,
          Phone:
            payload.phone ??
            null,
          Mobile:
            payload.mobile ??
            null,
          Team: null,
          Description: null,
          Actor:
            args.actor ||
            currentUser.name ||
            currentUser.email ||
            'client',
        };

        await api.post(
          API.masterUsers,
          apiPayload
        );

        await get().loadManagedUsers({
          unitId:
            get().getEffectiveUnitId(),
        });
      } catch (error) {
        console.error(
          'addManagedUser error',
          error
        );

        set({
          usersError:
            errorMessage(error) ??
            'Failed to add user',
        });
      } finally {
        set({
          isLoadingUsers: false,
        });
      }
    },

    updateManagedUser: async (
      id,
      patch
    ) => {
      const currentUser =
        get().getCurrentUser();

      if (
        !currentUser ||
        normalizeRole(
          currentUser.role
        ) !== 'master'
      ) {
        set({
          usersError: 'Forbidden',
        });

        return;
      }

      set({
        isLoadingUsers: true,
        usersError: null,
      });

      try {
        const payload: any = {
          Username:
            patch.username ?? null,
          Name: patch.name ?? null,
          Email: patch.email ?? null,
          Unit: patch.unit ?? null,
          UnitId:
            patch.unitId ?? null,
          Role: patch.role ?? null,
          Active:
            typeof patch.active ===
            'boolean'
              ? patch.active
                ? 1
                : 0
              : patch.active ?? null,
          Admin:
            typeof patch.admin ===
            'boolean'
              ? patch.admin
                ? 1
                : 0
              : patch.admin ?? null,
          Department:
            patch.department ?? null,
          Phone: patch.phone ?? null,
          Mobile:
            patch.mobile ?? null,
          Team: patch.team ?? null,
          Description:
            patch.description ?? null,
          Actor:
            patch.actor ||
            currentUser.name ||
            currentUser.email ||
            'client',
        };

        await api.put(
          API.masterUserById(id),
          payload
        );

        /**
         * Reload כדי לוודא שהרשימה עדיין
         * משויכת ליחידה הפעילה בלבד.
         */
        await get().loadManagedUsers({
          unitId:
            get().getEffectiveUnitId(),
        });
      } catch (error) {
        console.error(
          'updateManagedUser error',
          error
        );

        set({
          usersError:
            errorMessage(error) ??
            'Failed to update user',
        });
      } finally {
        set({
          isLoadingUsers: false,
        });
      }
    },

    deleteManagedUser: async (
      id
    ) => {
      const currentUser =
        get().getCurrentUser();

      if (
        !currentUser ||
        normalizeRole(
          currentUser.role
        ) !== 'master'
      ) {
        set({
          usersError: 'Forbidden',
        });

        return;
      }

      set({
        isLoadingUsers: true,
        usersError: null,
      });

      try {
        await api.delete(
          API.masterUserById(id)
        );

        set((state) => ({
          managedUsers:
            state.managedUsers.filter(
              (user) =>
                user.id !== id
            ),
        }));
      } catch (error) {
        console.error(
          'deleteManagedUser error',
          error
        );

        set({
          usersError:
            errorMessage(error) ??
            'Failed to delete user',
        });
      } finally {
        set({
          isLoadingUsers: false,
        });
      }
    },
});
