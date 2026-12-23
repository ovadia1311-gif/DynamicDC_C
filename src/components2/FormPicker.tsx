import React, { useEffect, useMemo } from 'react';
import { useHistory } from 'react-router-dom';
import { LayoutGrid, PlayCircle, ChevronLeft, ChevronRight, BarChart3 } from 'lucide-react';
import { useInspectionStore } from '../store/inspectionStore';
import { useTranslation } from '../i18n/useTranslations';
import { getFormModule } from '../forms/registry';
import { readActiveFormId } from '../store/helpers';
import type { FormType } from '../types/inspection';
import PageHeader from './shared/PageHeader';
import FullScreenSpinner from './shared/FullScreenSpinner';

/**
 * מסך בחירת טופס - נקודת הכניסה של הבודק.
 * - טופס אחד ביחידה: מדלגים ישר לטופס (כמו היום).
 * - כמה טפסים: כרטיס לכל טופס, ולמעלה "המשך בדיקה" אם יש בדיקה פתוחה.
 */
export default function FormPicker() {
  const navigate = useHistory();
  const { t, isRTL } = useTranslation();
  const {
    formTypes,
    formTypesLoaded,
    formTypesFromServer,
    loadFormTypes,
    selectedUnitId,
    currentForm,
    isAdmin,
    isMaster,
  } = useInspectionStore();

  useEffect(() => {
    loadFormTypes();
  }, [loadFormTypes, selectedUnitId]);

  const forms = useMemo(() => formTypes.filter((f) => getFormModule(f.code)), [formTypes]);
  const hasOpenForm = !!currentForm || !!readActiveFormId();
  const isManager = isAdmin() || isMaster();

  // טופס אחד בלבד - נכנסים ישר אליו
  useEffect(() => {
    if (formTypesLoaded && forms.length === 1) {
      navigate.replace(getFormModule(forms[0].code)!.newFormPath);
    }
  }, [formTypesLoaded, forms, navigate]);

  if (!formTypesLoaded || forms.length === 1) {
    return <FullScreenSpinner />;
  }

  const formName = (f: FormType) =>
    f.name || (f.code === 'device-inspection' ? t.formTypes.deviceInspection : f.code);

  const Arrow = isRTL ? ChevronLeft : ChevronRight;

  return (
    <div className="min-h-screen bg-gray-50" dir={isRTL ? 'rtl' : 'ltr'}>
      <PageHeader icon={LayoutGrid} title={t.formTypes.pickTitle} />

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {!formTypesFromServer && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
            {t.formTypes.notInstalled}
          </div>
        )}

        {hasOpenForm && (
          <button
            onClick={() => navigate.push('/inspection/scan')}
            className="w-full flex items-center gap-3 p-4 rounded-2xl bg-blue-600 text-white shadow-lg active:scale-[0.99] transition"
          >
            <PlayCircle className="w-7 h-7 flex-shrink-0" />
            <div className="flex-1 text-start">
              <div className="font-semibold">{t.dashboard.continueInspection}</div>
              <div className="text-sm opacity-90">{t.formTypes.continueOpen}</div>
            </div>
            <Arrow className="w-5 h-5" />
          </button>
        )}

        <p className="text-sm text-gray-600">{t.formTypes.pickSubtitle}</p>

        {forms.length === 0 ? (
          <div className="py-12 text-center text-gray-500 bg-white rounded-2xl shadow">{t.formTypes.noForms}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {forms.map((f) => {
              const module = getFormModule(f.code)!;
              const Icon = module.icon;
              return (
                <div key={f.id} className="bg-white rounded-2xl shadow hover:shadow-lg transition overflow-hidden">
                  <button
                    onClick={() => navigate.push(module.newFormPath)}
                    className="w-full flex items-center gap-4 p-5 text-start active:bg-gray-50"
                  >
                    <span className={`flex items-center justify-center w-14 h-14 rounded-xl flex-shrink-0 ${module.color}`}>
                      <Icon className="w-8 h-8" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-lg font-semibold text-gray-900">{formName(f)}</span>
                      {f.description && (
                        <span className="block text-sm text-gray-500 mt-0.5">{f.description}</span>
                      )}
                    </span>
                    <Arrow className="w-5 h-5 text-gray-400" />
                  </button>
                  {isManager && (
                    <button
                      onClick={() => navigate.push(module.dashboardPath)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 text-sm text-gray-600 border-t border-gray-100 hover:bg-gray-50"
                    >
                      <BarChart3 className="w-4 h-4" />
                      {t.formTypes.dashboard}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
