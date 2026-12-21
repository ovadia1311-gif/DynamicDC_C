/** ---------------- API paths ---------------- */

export const API = {
  forms: 'Form/forms',
  formsDevices: (formId: string) => `Form/forms/${formId}/devices`,
  updateDeviceInForm: (formId: string) =>
    `Form/forms/${formId}/update-device-in-form`,
  deleteInspectedDevice: (formId: string, deviceId: string) =>
    `Form/forms/${formId}/devices/${deviceId}`,

  devices: 'Device/devices',
  deviceById: (id: string) => `Device/devices/${id}`,
  deviceCheckNumber: 'Device/devices/check-device-number',

  inspectors: 'Inspector/inspectors',
  inspectorById: (id: string) => `Inspector/inspectors/${id}`,

  units: 'unit/units',
  unitById: (id: string) => `unit/units/${id}`,

  areas: 'Area/areas',
  areaById: (id: string) => `Area/areas/${id}`,

  auth: { adLogin: '/Auth' },

  masterUsers: 'master/users',
  masterUserById: (id: string) => `master/users/${id}`,
};
