import React from 'react';
import type { LucideIcon } from 'lucide-react';
import LanguageToggle from './LanguageToggle';
import UnitSelector from './UnitSelector';
import NavMenu from './NavMenu';

/** כותרת עמוד אחידה: אייקון + כותרת, ומימין/שמאל שפה, בחירת יחידה (MASTER) ותפריט */
export default function PageHeader({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <div className="bg-white shadow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Icon className="w-8 h-8 text-blue-600" />
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <UnitSelector />
            <NavMenu />
          </div>
        </div>
      </div>
    </div>
  );
}
