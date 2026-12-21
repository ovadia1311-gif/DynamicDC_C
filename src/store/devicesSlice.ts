import { api } from '../config/api';
import type { Device } from '../types/inspection';
import { API } from './apiPaths';
import { normalizeRole, belongsToUnit, errorMessage } from './helpers';
import type { InspectionState, SetState, GetState } from './storeTypes';

export type DevicesSliceKeys =
  | 'loadDevices'
  | 'loadDevicesByArea'
  | 'loadAllDevices'
  | 'addDevice'
  | 'updateDevice'
  | 'deleteDevice'
  | 'checkDeviceNumberExists';

export const createDevicesSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, DevicesSliceKeys> => ({
    /** ---------------- Devices ---------------- */

    loadDevices: async (areaId) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const unitId =
          get().getEffectiveUnitId();

        if (!unitId) {
          set({
            devices: [],
          });

          return;
        }

        const areaAllowed =
          get().areas.some(
            (area) =>
              String(area.id) ===
                String(areaId) &&
              String(area.unitId) ===
                String(unitId)
          );

        if (!areaAllowed) {
          set({
            devices: [],
          });

          return;
        }

        const { data } = await api.get(
          API.devices,
          {
            params: {
              areaId,
              unitId,
            },
          }
        );

        const devices: Device[] =
          (
            Array.isArray(data)
              ? data
              : []
          ).filter((device: any) =>
            belongsToUnit(
              device,
              unitId,
              get().areas
            )
          );

        set({
          devices,
        });
      } catch (error) {
        set({
          devices: [],
          error:
            errorMessage(error) ??
            'Failed to load devices',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    loadDevicesByArea: async (
      areaId
    ) => {
      await get().loadDevices(areaId);
    },

    loadAllDevices: async () => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const unitId =
          get().getEffectiveUnitId();

        if (!unitId) {
          set({
            devices: [],
          });

          return;
        }

        const { data } = await api.get(
          API.devices,
          {
            params: {
              unitId,
            },
          }
        );

        const devices: Device[] =
          (
            Array.isArray(data)
              ? data
              : []
          ).filter((device: any) =>
            belongsToUnit(
              device,
              unitId,
              get().areas
            )
          );

        set({
          devices,
        });
      } catch (error) {
        set({
          devices: [],
          error:
            errorMessage(error) ??
            'Failed to load devices',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    addDevice: async (device) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        if (!get().getEffectiveUnitId()) {
          throw new Error(
            'No active unit'
          );
        }

        await api.post(
          API.devices,
          device
        );

        await get().loadAllDevices();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to add device',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    updateDevice: async (device) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        if (!get().getEffectiveUnitId()) {
          throw new Error(
            'No active unit'
          );
        }

        await api.put(
          API.deviceById(
            (device as any).id
          ),
          device
        );

        await get().loadAllDevices();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to update device',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    deleteDevice: async (deviceId) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        if (!get().getEffectiveUnitId()) {
          throw new Error(
            'No active unit'
          );
        }

        await api.delete(
          API.deviceById(deviceId)
        );

        set((state) => ({
          devices:
            state.devices.filter(
              (device: any) =>
                device.id !== deviceId
            ),
        }));
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to delete device',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    checkDeviceNumberExists: async (
      deviceNumber,
      unitId,
      excludeDeviceId
    ) => {
      try {
        const effectiveUnitId =
          get().getEffectiveUnitId();

        /**
         * USER/ADMIN לא יכולים לבדוק מספר
         * במרחב של יחידה אחרת.
         */
        if (!effectiveUnitId) {
          return false;
        }

        const role = normalizeRole(
          get().getCurrentUser()?.role
        );

        const scopedUnitId =
          role === 'master'
            ? effectiveUnitId
            : effectiveUnitId;

        if (
          String(unitId) !==
          String(scopedUnitId)
        ) {
          return false;
        }

        const params: any = {
          deviceNumber,
          unitId: scopedUnitId,
        };

        if (excludeDeviceId) {
          params.excludeDeviceId =
            excludeDeviceId;
        }

        const { data } = await api.get(
          API.deviceCheckNumber,
          {
            params,
          }
        );

        return !!data?.exists;
      } catch (error) {
        console.error(
          'Error in checkDeviceNumberExists:',
          error
        );

        return false;
      }
    },
});
