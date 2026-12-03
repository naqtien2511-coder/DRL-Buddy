import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev: Vite :5173 → proxy /api sang FastAPI :8000 (cookie same-origin)
export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
