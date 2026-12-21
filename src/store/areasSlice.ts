import { api } from '../config/api';
import type { Area } from '../types/inspection';
import { API } from './apiPaths';
import { errorMessage } from './helpers';
import type { InspectionState, SetState, GetState } from './storeTypes';

export type AreasSliceKeys =
  | 'loadAreas'
  | 'addArea'
  | 'updateArea'
  | 'deleteArea';

export const createAreasSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, AreasSliceKeys> => ({
    /** ---------------- Areas ---------------- */

    loadAreas: async () => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const unitId =
          get().getEffectiveUnitId();

        if (!unitId) {
          set({
            areas: [],
          });

          return;
        }

        const { data } = await api.get(
          API.areas,
          {
            params: {
              unitId,
            },
          }
        );

        const areas: Area[] =
          (
            Array.isArray(data)
              ? data
              : []
          )
            .map((area: any) => ({
              id: String(
                area.id ??
                  area.Id ??
                  ''
              ),
              unitId: String(
                area.unitId ??
                  area.UnitId ??
                  ''
              ),
              name: String(
                area.name ??
                  area.Name ??
                  ''
              ),
              code: String(
                area.code ??
                  area.Code ??
                  ''
              ),
              description: String(
                area.description ??
                  area.Description ??
                  ''
              ),
              createdAt:
                area.createdAt
                  ? new Date(
                      area.createdAt
                    )
                  : new Date(),
              updatedAt:
                area.updatedAt
                  ? new Date(
                      area.updatedAt
                    )
                  : new Date(),
            }))
            .filter(
              (area) =>
                String(area.unitId) ===
                String(unitId)
            );

        set({
          areas,
        });
      } catch (error) {
        set({
          areas: [],
          error:
            errorMessage(error) ??
            'Failed to load areas',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    addArea: async (area) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        if (!get().isMaster()) {
          throw new Error('Forbidden');
        }

        const unitId =
          get().getEffectiveUnitId();

        if (!unitId) {
          throw new Error(
            'No active unit'
          );
        }

        await api.post(
          API.areas,
          {
            ...area,
            unitId,
          } as any
        );

        await get().loadAreas();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to add area',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    updateArea: async (area) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        if (!get().isMaster()) {
          throw new Error('Forbidden');
        }

        const unitId =
          get().getEffectiveUnitId();

        if (
          !unitId ||
          String(
            (area as any).unitId
          ) !== String(unitId)
        ) {
          throw new Error(
            'Area is outside active unit'
          );
        }

        await api.put(
          API.areaById(
            (area as any).id
          ),
          area as any
        );

        await get().loadAreas();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to update area',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    deleteArea: async (areaId) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        if (!get().isMaster()) {
          throw new Error('Forbidden');
        }

        const unitId =
          get().getEffectiveUnitId();

        const areaAllowed =
          get().areas.some(
            (area) =>
              String(area.id) ===
                String(areaId) &&
              String(area.unitId) ===
                String(unitId)
          );

        if (!areaAllowed) {
          throw new Error(
            'Area is outside active unit'
          );
        }

        await api.delete(
          API.areaById(areaId)
        );

        set((state) => ({
          areas:
            state.areas.filter(
              (area: any) =>
                area.id !== areaId
            ),
        }));
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to delete area',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },
});
