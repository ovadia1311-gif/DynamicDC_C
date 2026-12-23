import { api } from '../config/api';
import type { Device } from '../types/inspection';
import { API } from './apiPaths';
import { normalizeRole, belongsToUnit, errorMessage, asText } from './helpers';
import type { InspectionState, SetState, GetState } from './storeTypes';

/** שם המשתמש שמבצע את השינוי, לרישום בהיסטוריה */
const currentUserLabel = (user: { name?: string; email?: string } | null | undefined) =>
  user?.name || user?.email || null;

export type DevicesSliceKeys =
  | 'loadDevices'
  | 'loadDevicesByArea'
  | 'loadAllDevices'
  | 'addDevice'
  | 'updateDevice'
  | 'deleteDevice'
  | 'setDeviceActive'
  | 'getDeviceHistory'
  | 'checkDeviceNumberExists';

export const createDevicesSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, DevicesSliceKeys> => ({
    /** ---------------- Devices ---------------- */

    loadDevices: async (areaId, options) => {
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
              ...(options?.includeInactive ? { includeInactive: true } : {}),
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
      areaId,
      options
    ) => {
      await get().loadDevices(areaId, options);
    },

    loadAllDevices: async (options) => {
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
              ...(options?.includeInactive ? { includeInactive: true } : {}),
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
          {
            ...device,
            // מי ביצע את השינוי - נרשם בהיסטוריית המכשיר
            changedBy: currentUserLabel(get().getCurrentUser()),
          }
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

        // בשרת: העברה ללא פעיל (המכשיר וההיסטוריה שלו נשמרים)
        await api.delete(
          API.deviceById(deviceId),
          {
            params: {
              changedBy: currentUserLabel(get().getCurrentUser()),
            },
          }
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

    setDeviceActive: async (deviceId, isActive) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        await api.put(API.deviceActive(deviceId), {
          isActive,
          changedBy: currentUserLabel(get().getCurrentUser()),
        });

        set((state) => ({
          devices: state.devices.map((device) =>
            device.id === deviceId ? { ...device, isActive } : device
          ),
        }));
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to update device status',
        });
        throw error;
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    getDeviceHistory: async (deviceId) => {
      const { data } = await api.get(API.deviceHistory(deviceId));
      const d = data?.device ?? {};
      // שדות ריקים ב-DB יכולים להגיע כ-{} - asText מנרמל אותם ל-null
      return {
        device: {
          id: asText(d.id) ?? deviceId,
          deviceNumber: asText(d.deviceNumber) ?? '',
          location: asText(d.location),
          baCheck: asText(d.baCheck),
          areaName: asText(d.areaName),
          isActive: d.isActive !== false,
          createdAt: asText(d.createdAt) ?? '',
        },
        changes: (Array.isArray(data?.changes) ? data.changes : []).map((c: any) => ({
          id: asText(c.id) ?? '',
          fieldName: asText(c.fieldName) ?? '',
          oldValue: asText(c.oldValue),
          newValue: asText(c.newValue),
          changedBy: asText(c.changedBy),
          changedAt: asText(c.changedAt) ?? '',
        })),
        inspections: (Array.isArray(data?.inspections) ? data.inspections : []).map((i: any) => ({
          formId: asText(i.formId) ?? '',
          inspectionType: asText(i.inspectionType),
          notes: asText(i.notes),
          inspectedAt: asText(i.inspectedAt) ?? '',
          inspectorName: asText(i.inspectorName),
          shift: asText(i.shift),
          formStartTime: asText(i.formStartTime),
          formEndTime: asText(i.formEndTime),
          formAreaName: asText(i.formAreaName),
        })),
      };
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
