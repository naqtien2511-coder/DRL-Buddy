import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import "./index.css";
import "./theme.css";
import "./pages/dashboard-proportions.css";
import "./ui-system.css";
import "./motion-system.css";
import "./section-banners.css";
import "./character-rooms.css";
import "./activity-brief.css";
import "./activity-morph.css";
import "./account-tutorial.css";
import "./mobile-navigation.css";
import "./mobile-content.css";
import "./auto-collection.css";
import "./activity-discovery.css";
import "./buddy-chat.css";
import "./typography.css";
import "./account-toolbar.css";
import "./floating-glass.css";
import "./pages/dashboard-overview.css";
import "./pages/dashboard-bento.css";
import "./pages/dashboard-personality.css";
import "./pages/dashboard-alignment.css";
import "./pages/dashboard-stickers.css";
import "./pages/dashboard-quick-controls.css";
import "./pages/dashboard-scan-refinements.css";
import "./toast-notifications.css";
import "./workspace-stationery.css";
import "./experience-refinements.css";
import "./buddy-identity.css";
import "./login-finishing.css";
import "./landing.css";
import "./liquid-finishing.css";
import "./account-guided.css";
import "./account-hero-motion.css";
import "./readability-dashboard-account.css";
import "./sync-drop-overlay.css";
import "./readable-product-type.css";
import "./interaction-polish.css";
import "./regulation-adjustments.css";
import "./score-policy.css";
import "./reading-plan-refresh.css";
import "./route-explanation-refresh.css";
import "./warehouse-editorial.css";
import "./activity-regulation-reading.css";
import { ThemeProvider } from "./context/ThemeContext.jsx";

import "./journey.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
    <ToastProvider>
      <App />
    </ToastProvider>
    </ThemeProvider>
  </React.StrictMode>
);
