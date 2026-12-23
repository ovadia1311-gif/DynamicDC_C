import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FileStack, X, Plus, Save, AlertCircle } from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { useTranslation } from '../i18n/useTranslations';
import type { FormType, FormTypeSettings } from '../types/inspection';
import PageHeader from './shared/PageHeader';

/**
 * ניהול טפסים
 * - MASTER: כל הטפסים - שם, יחידת בעלים, פעיל, פתוח לשיתוף, זמין לכל היחידות, ויחידות משותפות.
 * - ADMIN:  הטפסים ביחידה שלו, והוספה/הסרה של טפסים שסומנו "פתוח לשיתוף" - ליחידה שלו בלבד.
 */
/** פירוט השגיאה מהשרת (סטטוס + הודעה), כדי שיהיה ברור למה השמירה נכשלה */
function serverErrorDetail(error: unknown): string {
  const e = error as { response?: { status?: number; data?: unknown }; message?: string };
  const status = e?.response?.status;
  const data = e?.response?.data;
  let text = '';
  if (typeof data === 'string') text = data;
  else if (data && typeof data === 'object') {
    const d = data as { title?: string; errors?: Record<string, string[]> };
    const fieldErrors = d.errors ? Object.values(d.errors).flat().join(' ') : '';
    text = [d.title, fieldErrors].filter(Boolean).join(' ');
  }
  if (!text) text = e?.message || '';
  return [status ? `(${status})` : '', text].filter(Boolean).join(' ').slice(0, 300);
}

export default function FormTypeManagement() {
  const { t, isRTL } = useTranslation();
  const ft = t.formTypes;
  const {
    units,
    allFormTypes,
    formTypes,
    loadAllFormTypes,
    loadFormTypes,
    updateFormTypeSettings,
    addFormTypeToUnit,
    removeFormTypeFromUnit,
    isMaster,
    getEffectiveUnitId,
    selectedUnitId,
    loadUnits,
  } = useInspectionStore();

  const master = isMaster();
  const myUnitId = getEffectiveUnitId();

  const [loading, setLoading] = useState(true);
  const [notInstalled, setNotInstalled] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadAllFormTypes(), loadFormTypes()]);
      setNotInstalled(false);
    } catch {
      setNotInstalled(true);
    } finally {
      setLoading(false);
    }
  }, [loadAllFormTypes, loadFormTypes]);

  useEffect(() => {
    reload();
  }, [reload, selectedUnitId]);

  // MASTER צריך את רשימת היחידות (בעלים / שיתוף), גם בכניסה ישירה למסך
  useEffect(() => {
    if (master && units.length === 0) {
      loadUnits();
    }
  }, [master, units.length, loadUnits]);

  const run = async (action: () => Promise<void>) => {
    setActionError(null);
    try {
      await action();
    } catch (error) {
      setActionError(`${ft.saveFailed}: ${serverErrorDetail(error)}`);
    }
  };

  const formName = (f: FormType) =>
    f.name || (f.code === 'device-inspection' ? ft.deviceInspection : f.code);

  return (
    <div className="min-h-screen bg-gray-50" dir={isRTL ? 'rtl' : 'ltr'}>
      <PageHeader icon={FileStack} title={ft.manageTitle} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {notInstalled && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
            {ft.notInstalled}
          </div>
        )}

        {actionError && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            {actionError}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : notInstalled ? null : master ? (
          <div className="space-y-4">
            {allFormTypes.map((f) => (
              <MasterFormCard
                key={f.id}
                form={f}
                title={formName(f)}
                units={units}
                onSave={(settings) => run(() => updateFormTypeSettings(f.id, settings))}
                onAddUnit={(unitId) => run(() => addFormTypeToUnit(f.id, unitId, false))}
                onRemoveUnit={(unitId) => run(() => removeFormTypeFromUnit(f.id, unitId))}
              />
            ))}
          </div>
        ) : (
          <AdminView
            myUnitId={myUnitId}
            myForms={formTypes}
            allForms={allFormTypes}
            formName={formName}
            onAdd={(id) => myUnitId && run(() => addFormTypeToUnit(id, myUnitId, true))}
            onRemove={(id) => myUnitId && run(() => removeFormTypeFromUnit(id, myUnitId))}
          />
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- MASTER */

function MasterFormCard({
  form,
  title,
  units,
  onSave,
  onAddUnit,
  onRemoveUnit,
}: {
  form: FormType;
  title: string;
  units: { id: string; name: string }[];
  onSave: (settings: FormTypeSettings) => Promise<void>;
  onAddUnit: (unitId: string) => Promise<void>;
  onRemoveUnit: (unitId: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const ft = t.formTypes;

  const initial: FormTypeSettings = useMemo(
    () => ({
      name: form.name,
      ownerUnitId: form.ownerUnitId ?? null,
      isShareable: form.isShareable,
      isForAllUnits: form.isForAllUnits,
      isActive: form.isActive !== false,
    }),
    [form]
  );
  const [draft, setDraft] = useState<FormTypeSettings>(initial);
  const [saving, setSaving] = useState(false);
  useEffect(() => setDraft(initial), [initial]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const shared = form.sharedUnits ?? [];
  const addable = units.filter(
    (u) => u.id !== draft.ownerUnitId && !shared.some((s) => s.unitId === u.id)
  );

  const toggle = (key: 'isActive' | 'isShareable' | 'isForAllUnits', label: string, hint?: string) => (
    <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
      <input
        type="checkbox"
        checked={draft[key]}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })}
        className="mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
      />
      <span>
        {label}
        {hint && <span className="block text-xs text-gray-500">{hint}</span>}
      </span>
    </label>
  );

  return (
    <div className={`bg-white rounded-lg shadow p-4 sm:p-6 space-y-4 ${draft.isActive ? '' : 'opacity-75'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-900">
          {title}
          <span className="block text-xs font-normal text-gray-400" dir="ltr">{form.code}</span>
        </h2>
        <button
          disabled={!dirty || saving}
          onClick={async () => {
            setSaving(true);
            await onSave(draft);
            setSaving(false);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Save className="w-4 h-4" />
          {t.common.save}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block text-sm">
          <span className="block text-gray-600 mb-1">{ft.name}</span>
          <input
            type="text"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
          />
        </label>
        <label className="block text-sm">
          <span className="block text-gray-600 mb-1">{ft.ownerUnit}</span>
          <select
            value={draft.ownerUnitId ?? ''}
            onChange={(e) => setDraft({ ...draft, ownerUnitId: e.target.value || null })}
            className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
          >
            <option value="">{ft.noOwner}</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-x-8 gap-y-3">
        {toggle('isActive', ft.active)}
        {toggle('isShareable', ft.shareable, ft.shareableHint)}
        {toggle('isForAllUnits', ft.forAllUnits)}
      </div>

      <div className="border-t border-gray-100 pt-4">
        <div className="text-sm text-gray-600 mb-2">{ft.sharedUnits}</div>
        <div className="flex flex-wrap items-center gap-2">
          {shared.length === 0 && <span className="text-sm text-gray-400">{ft.none}</span>}
          {shared.map((s) => (
            <span key={s.unitId} className="inline-flex items-center gap-1 ps-3 pe-1 py-1 rounded-full bg-blue-50 text-blue-700 text-sm">
              {s.unitName}
              <button
                onClick={() => onRemoveUnit(s.unitId)}
                className="p-0.5 rounded-full hover:bg-blue-100"
                aria-label={`${t.common.delete} ${s.unitName}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
          {addable.length > 0 && (
            <select
              value=""
              onChange={(e) => e.target.value && onAddUnit(e.target.value)}
              aria-label={ft.addUnit}
              className="rounded-full border-gray-300 text-sm py-1"
            >
              <option value="">+ {ft.addUnit}</option>
              {addable.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          )}
        </div>
        {draft.isForAllUnits && (
          <p className="text-xs text-gray-500 mt-2">{ft.viaAll}</p>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- ADMIN */

function AdminView({
  myUnitId,
  myForms,
  allForms,
  formName,
  onAdd,
  onRemove,
}: {
  myUnitId: string | null;
  myForms: FormType[];
  allForms: FormType[];
  formName: (f: FormType) => string;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const { t } = useTranslation();
  const ft = t.formTypes;

  const myIds = new Set(myForms.map((f) => f.id));
  const available = allForms.filter((f) => f.isShareable && f.isActive !== false && !myIds.has(f.id));

  const accessLabel = (f: FormType) =>
    f.accessType === 'all' ? ft.viaAll : f.accessType === 'owner' ? ft.viaOwner : ft.viaShared;

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-lg shadow">
        <h2 className="px-4 sm:px-6 py-4 border-b border-gray-200 text-lg font-semibold text-gray-900">{ft.myUnitForms}</h2>
        <ul className="divide-y divide-gray-100">
          {myForms.length === 0 && <li className="px-4 sm:px-6 py-6 text-sm text-gray-500">{ft.noForms}</li>}
          {myForms.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3">
              <div>
                <div className="font-medium text-gray-900">{formName(f)}</div>
                <div className="text-xs text-gray-500">{accessLabel(f)}</div>
              </div>
              {f.accessType === 'shared' && myUnitId && (
                <button
                  onClick={() => onRemove(f.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm text-red-600 bg-red-50 hover:bg-red-100"
                >
                  <X className="w-4 h-4" />
                  {ft.removeFromMyUnit}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white rounded-lg shadow">
        <h2 className="px-4 sm:px-6 py-4 border-b border-gray-200 text-lg font-semibold text-gray-900">{ft.availableToAdd}</h2>
        <ul className="divide-y divide-gray-100">
          {available.length === 0 && <li className="px-4 sm:px-6 py-6 text-sm text-gray-500">{ft.noneAvailable}</li>}
          {available.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3">
              <div>
                <div className="font-medium text-gray-900">{formName(f)}</div>
                {f.ownerUnitName && <div className="text-xs text-gray-500">{ft.ownerUnit}: {f.ownerUnitName}</div>}
              </div>
              <button
                onClick={() => onAdd(f.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm text-white bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" />
                {ft.addToMyUnit}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
