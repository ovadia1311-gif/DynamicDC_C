import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { X, ClipboardCheck, Pencil, PlusCircle, AlertCircle } from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { useTranslation } from '../i18n/useTranslations';
import type { DeviceHistory } from '../types/inspection';

/**
 * היסטוריית מכשיר: ציר זמן אחד של יצירה, שינויים ובדיקות.
 * בדיקה מציגה את שם הבודק (מהטופס), שינוי מציג מי ביצע אותו.
 */
type Filter = 'all' | 'inspections' | 'changes';

type TimelineItem =
  | { kind: 'created'; at: string }
  | { kind: 'change'; at: string; fieldName: string; oldValue: string | null; newValue: string | null; changedBy: string | null }
  | {
      kind: 'inspection';
      at: string;
      formId: string;
      inspectorName: string | null;
      inspectionType: string | null;
      notes: string | null;
      shift: string | null;
      formAreaName: string | null;
    };

interface Props {
  deviceId: string;
  deviceNumber: string;
  onClose: () => void;
}

export default function DeviceHistoryDialog({ deviceId, deviceNumber, onClose }: Props) {
  const { t, isRTL } = useTranslation();
  const navigate = useHistory();
  const getDeviceHistory = useInspectionStore((s) => s.getDeviceHistory);

  const [data, setData] = useState<DeviceHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    getDeviceHistory(deviceId)
      .then((result) => !cancelled && setData(result))
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [deviceId, getDeviceHistory]);

  // ---- תוויות ----
  const dm = t.deviceManagement;

  const fieldLabel = (field: string) => {
    switch (field) {
      case 'DeviceNumber': return dm.deviceNumber;
      case 'Location': return dm.location;
      case 'BACheck': return dm.baCheck;
      case 'ManagerNotes': return dm.managerNotes;
      case 'Terminal': return dm.terminal;
      case 'Area': return dm.fieldArea;
      case 'Unit': return dm.fieldUnit;
      case 'IsActive': return dm.fieldStatus;
      default: return field;
    }
  };

  const valueLabel = (field: string, value: string | null) => {
    if (value === null || value === undefined || value === '') return dm.noValue;
    if (field === 'BACheck') {
      return t.baCheck[value.toLowerCase() as keyof typeof t.baCheck] || value;
    }
    if (field === 'IsActive') {
      return value === '1' || value.toLowerCase() === 'true' ? dm.active : dm.inactive;
    }
    return value;
  };

  const inspectionTypeLabel = (value: string | null) =>
    value ? t.deviceDetails[value as 'routine' | 'maintenance' | 'repair'] || value : '';

  const shiftLabel = (value: string | null) =>
    value ? (t.dashboard[value as keyof typeof t.dashboard] as string) || value : '';

  const formatDate = (value: string) => {
    const d = new Date(value);
    return isNaN(d.getTime()) ? value : d.toLocaleString();
  };

  // ---- ציר זמן אחד, מהחדש לישן ----
  const items = useMemo<TimelineItem[]>(() => {
    if (!data) return [];
    const list: TimelineItem[] = [];

    if (filter !== 'inspections') {
      data.changes.forEach((c) =>
        list.push({
          kind: 'change',
          at: c.changedAt,
          fieldName: c.fieldName,
          oldValue: c.oldValue,
          newValue: c.newValue,
          changedBy: c.changedBy,
        })
      );
      if (data.device?.createdAt) list.push({ kind: 'created', at: data.device.createdAt });
    }

    if (filter !== 'changes') {
      data.inspections.forEach((i) =>
        list.push({
          kind: 'inspection',
          at: i.inspectedAt,
          formId: i.formId,
          inspectorName: i.inspectorName,
          inspectionType: i.inspectionType,
          notes: i.notes,
          shift: i.shift,
          formAreaName: i.formAreaName,
        })
      );
    }

    return list.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  }, [data, filter]);

  const filterButton = (value: Filter, label: string, count?: number) => (
    <button
      key={value}
      onClick={() => setFilter(value)}
      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
        filter === value ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      }`}
    >
      {label}
      {count !== undefined && <span className="opacity-75"> ({count})</span>}
    </button>
  );

  return (
    <div
      className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-end sm:items-center justify-center sm:p-4 z-50"
      onClick={onClose}
    >
      <div
        dir={isRTL ? 'rtl' : 'ltr'}
        className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-lg shadow-xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-4 sm:p-6 border-b border-gray-200">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {dm.historyTitle} · {deviceNumber}
            </h3>
            {data?.device && (
              <p className="text-sm text-gray-500 mt-1">
                {[data.device.location, data.device.areaName].filter(Boolean).join(' · ')}
                {data.device.isActive === false && (
                  <span className="ms-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-700">
                    {dm.inactive}
                  </span>
                )}
              </p>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-md hover:bg-gray-100" aria-label={t.common.cancel}>
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 px-4 sm:px-6 pt-4">
          {filterButton('all', dm.historyAll)}
          {filterButton('inspections', dm.historyInspections, data?.inspections.length)}
          {filterButton('changes', dm.historyChanges, data?.changes.length)}
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-4 sm:p-6">
          {loading && (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          )}

          {!loading && failed && (
            <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {dm.historyLoadFailed}
            </div>
          )}

          {!loading && !failed && items.length === 0 && (
            <p className="text-center text-sm text-gray-500 py-10">{dm.historyEmpty}</p>
          )}

          {!loading && !failed && items.length > 0 && (
            <ol className="relative border-s-2 border-gray-200 ms-3 space-y-5">
              {items.map((item, index) => (
                <li key={`${item.kind}-${item.at}-${index}`} className="ms-6">
                  <span
                    className={`absolute -start-[13px] flex items-center justify-center w-6 h-6 rounded-full ring-4 ring-white ${
                      item.kind === 'inspection'
                        ? 'bg-blue-100 text-blue-600'
                        : item.kind === 'change'
                          ? 'bg-amber-100 text-amber-600'
                          : 'bg-green-100 text-green-600'
                    }`}
                  >
                    {item.kind === 'inspection' ? (
                      <ClipboardCheck className="w-3.5 h-3.5" />
                    ) : item.kind === 'change' ? (
                      <Pencil className="w-3.5 h-3.5" />
                    ) : (
                      <PlusCircle className="w-3.5 h-3.5" />
                    )}
                  </span>

                  <time className="block text-xs text-gray-500 mb-1">{formatDate(item.at)}</time>

                  {item.kind === 'created' && (
                    <p className="text-sm font-medium text-gray-900">{dm.historyCreated}</p>
                  )}

                  {item.kind === 'change' && (
                    <div className="text-sm">
                      <p className="font-medium text-gray-900">{fieldLabel(item.fieldName)}</p>
                      <p className="text-gray-700 break-words">
                        <span className="line-through text-gray-400">{valueLabel(item.fieldName, item.oldValue)}</span>
                        <span className="mx-2 text-gray-400">{isRTL ? '←' : '→'}</span>
                        <span>{valueLabel(item.fieldName, item.newValue)}</span>
                      </p>
                      {item.changedBy && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          {dm.changedBy}: {item.changedBy}
                        </p>
                      )}
                    </div>
                  )}

                  {item.kind === 'inspection' && (
                    <div className="text-sm">
                      <p className="font-medium text-gray-900">
                        {inspectionTypeLabel(item.inspectionType) || dm.historyInspections}
                      </p>
                      <p className="text-gray-700">
                        {dm.inspectedBy}: {item.inspectorName || '-'}
                        {(item.shift || item.formAreaName) && (
                          <span className="text-gray-500">
                            {' · '}
                            {[shiftLabel(item.shift), item.formAreaName].filter(Boolean).join(' · ')}
                          </span>
                        )}
                      </p>
                      {item.notes && <p className="text-gray-600 mt-0.5 break-words">{item.notes}</p>}
                      <button
                        onClick={() => navigate.push(`/management/form/${item.formId}`)}
                        className="text-xs text-blue-600 hover:text-blue-800 mt-1"
                      >
                        {dm.openForm}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
