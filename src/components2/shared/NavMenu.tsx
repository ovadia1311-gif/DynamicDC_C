import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  Menu,
  X,
  FilePlus,
  Users,
  Building2,
  Shield,
  ClipboardList,
  Settings,
  LogOut,
  FileStack,
} from 'lucide-react';
import { useInspectionStore } from '../../store/inspectionStore';
import { useTranslation } from '../../i18n/useTranslations';

/**
 * תפריט ניווט משותף (כפתור + מגירה) - אותם פריטים ואותו עיצוב כמו בדשבורד.
 * משמש במסכים שלא היה בהם תפריט (למשל ניהול משתמשים).
 */
export default function NavMenu() {
  const navigate = useHistory();
  const { t, isRTL } = useTranslation();
  const { isAdmin, isMaster, signOut } = useInspectionStore();
  const [isOpen, setIsOpen] = useState(false);

  const go = (path: string) => {
    setIsOpen(false);
    navigate.push(path);
  };

  const handleLogout = async () => {
    setIsOpen(false);
    try {
      await signOut();
      navigate.push('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const itemClass = `w-full flex items-center ${isRTL ? 'space-x-reverse' : ''} space-x-3 px-4 py-4 rounded-lg transition-colors duration-200`;

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-gray-600 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-md"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={() => setIsOpen(false)}>
          <div
            className={`absolute ${isRTL ? 'left-0' : 'right-0'} top-0 h-full w-80 sm:w-96 max-w-full bg-white shadow-xl overflow-y-auto`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">{t.nav.dashboard}</h3>
                <button onClick={() => setIsOpen(false)} className="p-2 rounded-md hover:bg-gray-100">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <button onClick={() => go('/forms')} className={`${itemClass} text-blue-600 bg-blue-50 hover:bg-blue-100`}>
                <FilePlus className="w-6 h-6 flex-shrink-0" />
                <span className="font-medium">{t.dashboard.newForm}</span>
              </button>

              {(isAdmin() || isMaster()) && (
                <button onClick={() => go('/management-dashboard/inspectors')} className={`${itemClass} text-purple-600 bg-purple-50 hover:bg-purple-100`}>
                  <Users className="w-6 h-6 flex-shrink-0" />
                  <span className="font-medium">{t.dashboard.manageInspectors}</span>
                </button>
              )}

              {(isAdmin() || isMaster()) && (
                <button onClick={() => go('/management/form-types')} className={`${itemClass} text-indigo-600 bg-indigo-50 hover:bg-indigo-100`}>
                  <FileStack className="w-6 h-6 flex-shrink-0" />
                  <span className="font-medium">{t.formTypes.manageTitle}</span>
                </button>
              )}

              {isMaster() && (
                <>
                  <button onClick={() => go('/management/units-areas')} className={`${itemClass} text-green-600 bg-green-50 hover:bg-green-100`}>
                    <Building2 className="w-6 h-6 flex-shrink-0" />
                    <span className="font-medium">{t.unitAreaManagement.title}</span>
                  </button>
                  <button onClick={() => go('/management/master/users')} className={`${itemClass} text-orange-600 bg-green-50 hover:bg-green-100`}>
                    <Shield className="w-6 h-6 flex-shrink-0" />
                    <span className="font-medium">{t.master.userManagementTitle}</span>
                  </button>
                </>
              )}

              <div className="border-t border-gray-200 my-4"></div>

              <button onClick={() => go('/management-dashboard?view=forms')} className={`${itemClass} text-gray-600 hover:bg-gray-50`}>
                <ClipboardList className="w-6 h-6 flex-shrink-0" />
                <span className="font-medium">{t.dashboard.inspectionForms}</span>
              </button>

              {(isAdmin() || isMaster()) && (
                <button onClick={() => go('/management-dashboard?view=devices')} className={`${itemClass} text-gray-600 hover:bg-gray-50`}>
                  <Settings className="w-6 h-6 flex-shrink-0" />
                  <span className="font-medium">{t.dashboard.deviceManagement}</span>
                </button>
              )}

              <div className="border-t border-gray-200 my-4"></div>

              <button onClick={handleLogout} className={`${itemClass} text-red-600 bg-red-50 hover:bg-red-100`}>
                <LogOut className="w-6 h-6 flex-shrink-0" />
                <span className="font-medium">{t.nav.logout}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
