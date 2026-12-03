import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const logoPath = fileURLToPath(
  new URL("./docs/assets/images/zerokit logo.svg", import.meta.url),
);
const logoDataUrl = `data:image/svg+xml,${encodeURIComponent(readFileSync(logoPath, "utf8"))}`;

export default defineConfig({
  build: {
    assetsInlineLimit: 0,
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        id: "/",
        name: "ZeroKit — Offline Emergency Kit",
        short_name: "ZeroKit",
        description:
          "An offline-first emergency preparedness kit for zero-signal situations.",
        theme_color: "#0B0E14",
        background_color: "#0B0E14",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: logoDataUrl,
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        cleanupOutdatedCaches: true,
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
      },
    }),
  ],
});
