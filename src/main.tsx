import React from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import "./index.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("ZeroKit application root was not found.");
}

createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

registerSW({
  immediate: true,
  onRegisterError(error) {
    console.error("ZeroKit Service Worker registration failed.", error);
    window.dispatchEvent(new Event("zerokit:service-worker-error"));
  },
});
