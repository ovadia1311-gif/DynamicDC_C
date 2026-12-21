
// src/index.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import reportWebVitals from "./reportWebVitals";
import { HashRouter } from "react-router-dom";
import { loadAppConfig, initApiBase } from "./config/api";

const rootEl = document.getElementById("root") as HTMLElement;
const root = ReactDOM.createRoot(rootEl);

// אתחול לפני רינדור – אין render עד שה-baseURL מוכן
(async () => {
  try {
    await loadAppConfig(); // קורא public/config.json
    initApiBase();         // קובע axios.defaults.baseURL כולל כלל IAADOM
  } catch (e) {
    console.error("Bootstrap failed:", e);
    // בלי config.json אין כתובת שרת ושום בקשה לא תעבוד - מציגים שגיאה ברורה במקום אפליקציה שבורה
    root.render(
      <div dir="rtl" style={{ padding: 32, fontFamily: "sans-serif", textAlign: "center" }}>
        <h2>שגיאה בטעינת הגדרות המערכת</h2>
        <p>הקובץ config.json לא נטען. יש לפנות למנהל המערכת.</p>
      </div>
    );
    return;
  }

  root.render(
    <HashRouter>
      <App />
    </HashRouter>
  );
  reportWebVitals();
})();
