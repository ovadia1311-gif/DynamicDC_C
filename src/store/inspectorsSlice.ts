import { api } from '../config/api';
import type { Inspector, InspectorRole } from '../types/inspection';
import { API } from './apiPaths';
import { belongsToUnit, errorMessage } from './helpers';
import type { InspectionState, SetState, GetState } from './storeTypes';

export type InspectorsSliceKeys =
  | 'loadInspectors'
  | 'addInspector'
  | 'updateInspector'
  | 'deleteInspector';

export const createInspectorsSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, InspectorsSliceKeys> => ({
    /** ---------------- Inspectors ---------------- */

    loadInspectors: async () => {
      set({
        isLoadingInspectors: true,
        inspectorsError: null,
      });

      try {
        const unitId =
          get().getEffectiveUnitId();

        if (!unitId) {
          set({
            inspectors: [],
          });

          return;
        }

        const { data } = await api.get(
          API.inspectors,
          {
            params: {
              unitId,
            },
          }
        );

        const inspectors: Inspector[] =
          (
            Array.isArray(data)
              ? data
              : []
          )
            .map((inspector: any) => ({
              id: String(
                inspector.id ??
                  inspector.Id ??
                  ''
              ),
              name: String(
                inspector.name ??
                  inspector.Name ??
                  ''
              ),
              role:
                (inspector.role ??
                  inspector.Role ??
                  'inspector') as InspectorRole,
              unitId:
                inspector.unitId != null
                  ? String(
                      inspector.unitId
                    )
                  : inspector.UnitId != null
                  ? String(
                      inspector.UnitId
                    )
                  : undefined,
              createdAt:
                inspector.createdAt
                  ? new Date(
                      inspector.createdAt
                    )
                  : new Date(),
              updatedAt:
                inspector.updatedAt
                  ? new Date(
                      inspector.updatedAt
                    )
                  : new Date(),
            }))
            .filter((inspector: any) =>
              belongsToUnit(
                inspector,
                unitId,
                get().areas
              )
            );

        set({
          inspectors,
        });
      } catch (error) {
        set({
          inspectors: [],
          inspectorsError:
            errorMessage(error) ??
            'Failed to load inspectors',
        });
      } finally {
        set({
          isLoadingInspectors: false,
        });
      }
    },

    addInspector: async (
      inspector
    ) => {
      set({
        isLoadingInspectors: true,
        inspectorsError: null,
      });

      try {
        const unitId =
          get().getEffectiveUnitId();

        if (!unitId) {
          throw new Error(
            'No active unit'
          );
        }

        /**
         * לא סומכים על unitId שמגיע מהטופס.
         */
        await api.post(
          API.inspectors,
          {
            ...inspector,
            unitId,
          }
        );

        await get().loadInspectors();
      } catch (error) {
        set({
          inspectorsError:
            errorMessage(error) ??
            'Failed to add inspector',
        });
      } finally {
        set({
          isLoadingInspectors: false,
        });
      }
    },

    updateInspector: async (
      inspector
    ) => {
      set({
        isLoadingInspectors: true,
        inspectorsError: null,
      });

      try {
        const unitId =
          get().getEffectiveUnitId();

        if (!unitId) {
          throw new Error(
            'No active unit'
          );
        }

        await api.put(
          API.inspectorById(
            (inspector as any).id
          ),
          {
            ...inspector,
            unitId,
          }
        );

        await get().loadInspectors();
      } catch (error) {
        set({
          inspectorsError:
            errorMessage(error) ??
            'Failed to update inspector',
        });
      } finally {
        set({
          isLoadingInspectors: false,
        });
      }
    },

    deleteInspector: async (
      inspectorId
    ) => {
      set({
        isLoadingInspectors: true,
        inspectorsError: null,
      });

      try {
        if (!get().getEffectiveUnitId()) {
          throw new Error(
            'No active unit'
          );
        }

        await api.delete(
          API.inspectorById(inspectorId)
        );

        set((state) => ({
          inspectors:
            state.inspectors.filter(
              (inspector: any) =>
                inspector.id !==
                inspectorId
            ),
        }));
      } catch (error) {
        set({
          inspectorsError:
            errorMessage(error) ??
            'Failed to delete inspector',
        });
      } finally {
        set({
          isLoadingInspectors: false,
        });
      }
    },
});
