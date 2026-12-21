
// src/App.tsx
import React, { useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import { ConfigProvider, theme } from 'antd';
import heIL from 'antd/lib/locale/he_IL';
import enUS from 'antd/lib/locale/en_US';
import { useTranslation } from './i18n/useTranslations';
import { AppRouter } from './router';
import { setUnauthorizedHandler } from './config/api';
import { useInspectionStore } from './store/inspectionStore';

const App: React.FC = () => {
  const { isRTL } = useTranslation();
  const history = useHistory();

  // אם השרת מחזיר 401 (סשן לא תקף) - מתנתקים ועוברים למסך הלוגין
  useEffect(() => {
    setUnauthorizedHandler(() => {
      useInspectionStore.getState().signOut();
      history.push('/login');
    });
    return () => setUnauthorizedHandler(null);
  }, [history]);

  // אחרי רענון / שינה של הטלפון - משחזרים את הטופס הפעיל (אם היה)
  useEffect(() => {
    useInspectionStore.getState().restoreCurrentForm();
  }, []);

  // אם יש לך dark mode מה-store אחר—תחליף כאן.
  const isDarkMode = false;
  const { defaultAlgorithm, darkAlgorithm } = theme;

  return (
    <ConfigProvider
      direction={isRTL ? 'rtl' : 'ltr'}
      locale={isRTL ? heIL : enUS}
      theme={{ algorithm: isDarkMode ? darkAlgorithm : defaultAlgorithm }}
    >
      <AppRouter />
    </ConfigProvider>
  );
};

export default App;
