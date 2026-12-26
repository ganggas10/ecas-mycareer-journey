import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          "supabase-vendor": ["@supabase/supabase-js", "@tanstack/react-query"],
          "charts-vendor": ["recharts"],
          "i18n-vendor": ["i18next", "react-i18next"],
        },
      },
    },
  },
  server: {
    port: 5173,
  },
});
