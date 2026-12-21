import { api } from '../config/api';
import type { InspectionForm } from '../types/inspection';
import { API } from './apiPaths';
import { belongsToUnit, errorMessage } from './helpers';
import type { InspectionState, SetState, GetState } from './storeTypes';

export type FormsSliceKeys =
  | 'setCurrentForm'
  | 'addForm'
  | 'updateForm'
  | 'deleteForm'
  | 'loadForms'
  | 'loadMoreForms'
  | 'resetFormsDateRange'
  | 'updateDeviceInForm'
  | 'uninspectDeviceInForm';

export const createFormsSlice = (
  set: SetState,
  get: GetState
): Pick<InspectionState, FormsSliceKeys> => ({
    setCurrentForm: (form) => {
      set({
        currentForm: form,
      });
    },

    /** ---------------- Forms ---------------- */

    addForm: async (form) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const unitId =
          get().getEffectiveUnitId();

        if (!unitId) {
          throw new Error(
            'No active unit'
          );
        }

        await api.post(API.forms, form);

        if ((form as any).devices?.length) {
          await api.post(
            API.formsDevices((form as any).id),
            (form as any).devices
          );
        }

        await get().loadForms();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to add form',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    updateForm: async (form) => {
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
          `${API.forms}/${(form as any).id}`,
          form
        );

        await get().loadForms();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to update form',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    deleteForm: async (formId) => {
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
          `${API.forms}/${formId}`
        );

        await get().loadForms();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to delete form',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    loadForms: async () => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const unitId =
          get().getEffectiveUnitId();

        if (!unitId) {
          set({
            forms: [],
            hasMoreForms: false,
          });

          return;
        }

        const { formsDateRange } = get();

        const params = {
          startDate:
            formsDateRange.startDate.toISOString(),
          endDate:
            formsDateRange.endDate.toISOString(),
          unitId,
        };

        const { data } = await api.get(
          API.forms,
          {
            params,
          }
        );

        const rawForms: InspectionForm[] =
          Array.isArray(data)
            ? data
            : [];

        const scopedForms =
          rawForms.filter((form: any) =>
            belongsToUnit(
              form,
              unitId,
              get().areas
            )
          );

        set({
          forms: scopedForms,
          hasMoreForms:
            rawForms.length === 50,
        });
      } catch (error) {
        set({
          forms: [],
          error:
            errorMessage(error) ??
            'Failed to load forms',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    loadMoreForms: async () => {
      const {
        isLoadingMoreForms,
        hasMoreForms,
        forms,
        formsDateRange,
      } = get();

      if (
        isLoadingMoreForms ||
        !hasMoreForms
      ) {
        return;
      }

      const unitId =
        get().getEffectiveUnitId();

      if (!unitId) {
        set({
          hasMoreForms: false,
        });

        return;
      }

      set({
        isLoadingMoreForms: true,
        error: null,
      });

      try {
        const currentStart =
          formsDateRange.startDate;

        const newEnd =
          new Date(currentStart);

        newEnd.setDate(
          newEnd.getDate() - 1
        );

        const newStart = new Date(
          newEnd.getFullYear(),
          newEnd.getMonth(),
          1
        );

        const params = {
          startDate:
            newStart.toISOString(),
          endDate:
            newEnd.toISOString(),
          limit: 50,
          unitId,
        };

        const { data } = await api.get(
          API.forms,
          {
            params,
          }
        );

        const rawForms: InspectionForm[] =
          Array.isArray(data)
            ? data
            : [];

        const scopedForms =
          rawForms.filter((form: any) =>
            belongsToUnit(
              form,
              unitId,
              get().areas
            )
          );

        set({
          forms: [
            ...forms,
            ...scopedForms,
          ],

          formsDateRange: {
            startDate: newStart,
            endDate:
              formsDateRange.endDate,
          },

          hasMoreForms:
            rawForms.length === 50,
        });
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to load more forms',
        });
      } finally {
        set({
          isLoadingMoreForms: false,
        });
      }
    },

    resetFormsDateRange: () => {
      set({
        formsDateRange: {
          startDate: new Date(
            new Date().getFullYear(),
            new Date().getMonth(),
            1
          ),
          endDate: new Date(),
        },
        hasMoreForms: true,
        forms: [],
      });
    },

    updateDeviceInForm: async (
      formId,
      device
    ) => {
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
          API.updateDeviceInForm(formId),
          {
            deviceId: device.id,
            inspectionType:
              device.inspectionType,
            notes: device.notes || '',
            inspectedAt:
              device.inspectedAt ||
              new Date(),
          }
        );

        await get().loadForms();
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to update device in form',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },

    uninspectDeviceInForm: async (
      formId,
      deviceId
    ) => {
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
          API.deleteInspectedDevice(
            formId,
            deviceId
          )
        );

        const currentForm =
          get().currentForm;

        if (currentForm) {
          set({
            currentForm: {
              ...currentForm,
              devices:
                currentForm.devices.filter(
                  (device: any) =>
                    (device.id ??
                      device.deviceId) !==
                    deviceId
                ),
            },
          });
        }
      } catch (error) {
        set({
          error:
            errorMessage(error) ??
            'Failed to uninspect device',
        });
      } finally {
        set({
          isLoading: false,
        });
      }
    },
});
