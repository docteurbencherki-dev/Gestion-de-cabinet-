import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AppProviders } from "./context/AppProviders";
import { TrialGate } from "./components/TrialGate";
import { installStaticWebFallback } from "./lib/staticWebFallback";
import "./index.css";

if (import.meta.env.VITE_STATIC_PAGES_MODE === "true") {
  installStaticWebFallback();
}

const rootElement = document.getElementById("root");
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <TrialGate>
        <AppProviders>
          <App />
        </AppProviders>
      </TrialGate>
    </React.StrictMode>
  );
}
