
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
    // כמו מההתחלה: לא עוצרים את האפליקציה, רק רושמים שגיאה ב-Console (F12)
    console.error("Bootstrap failed - config.json was not loaded:", e);
  }

  root.render(
    <HashRouter>
      <App />
    </HashRouter>
  );
  reportWebVitals();
})();
