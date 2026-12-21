import { api } from '../config/api';
import type { Unit } from '../types/inspection';
import { API } from './apiPaths';
import { normalizeRole, errorMessage } from './helpers';
import type { InspectionState, SetState, GetState } from './storeTypes';

export type UnitsSliceKeys =
  | 'loadUnits'
  | 'addUnit'
  | 'updateUnit'
  | 'deleteUnit';

export const createUnitsSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, UnitsSliceKeys> => ({
    /** ---------------- Units ---------------- */

    loadUnits: async () => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const user =
          get().getCurrentUser();

        if (!user) {
          set({
            units: [],
          });

          return;
        }

        const role =
          normalizeRole(user.role);

        const { data } = await api.get(
          API.units,
          role === 'master'
            ? undefined
            : {
                params: {
                  unitId: user.unitId,
                },
              }
        );

        let units: Unit[] =
          (
            Array.isArray(data)
              ? data
              : []
          ).map((unit: any) => ({
            id: String(
              unit.id ??
                unit.Id ??
                ''
            ),
            name: String(
              unit.name ??
                unit.Name ??
                ''
            ),
            code: String(
              unit.code ??
                unit.Code ??
                ''
            ),
            description: String(
              unit.description ??
                unit.Description ??
                ''
            ),
            createdAt:
              unit.createdAt
                ? new Date(
                    unit.createdAt
                  )
                : new Date(),
            updatedAt:
              unit.updatedAt
                ? new Date(
                    unit.updatedAt
                  )
                : new Date(),
          }));

        /**
         * גם אם השרת החזיר בטעות את כל היחידות,
         * USER / ADMIN שומרים ב-store רק את שלהם.
         */
        if (role !== 'master') {
          const ownUnitId = user.unitId
            ? String(user.unitId)
            : null;

          units = ownUnitId
            ? units.filter(
                (unit) =>
                  String(unit.id) ===
                  ownUnitId
              )
            : [];
        }

        set({
          units,
        });
      } catch (error) {
        set({
          units: [],
          error:
            errorMessage(error) ??
            'Failed to load units',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    addUnit: async (unit) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        if (!get().isMaster()) {
          throw new Error('Forbidden');
        }

        await api.post(
          API.units,
          unit
        );

        await get().loadUnits();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to add unit',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    updateUnit: async (unit) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        if (!get().isMaster()) {
          throw new Error('Forbidden');
        }

        await api.put(
          API.unitById(
            (unit as any).id
          ),
          unit
        );

        await get().loadUnits();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to update unit',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    deleteUnit: async (unitId) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        if (!get().isMaster()) {
          throw new Error('Forbidden');
        }

        await api.delete(
          API.unitById(unitId)
        );

        set((state) => ({
          units:
            state.units.filter(
              (unit: any) =>
                unit.id !== unitId
            ),
        }));
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to delete unit',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },
});
