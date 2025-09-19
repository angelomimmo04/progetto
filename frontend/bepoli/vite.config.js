import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  // 👉 Se vuoi evitare che Vite cambi porta da solo, tieni strictPort: true
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    open: true, // apre il browser automaticamente
    proxy: {
    "/api": { target: "http://localhost:3000", changeOrigin: true },
    "/csrf-token": { target: "http://localhost:3000", changeOrigin: true },

    // 👇 aggiunte per auth
    "/login": { target: "http://localhost:3000", changeOrigin: true },
    "/register": { target: "http://localhost:3000", changeOrigin: true },
    "/logout": { target: "http://localhost:3000", changeOrigin: true },
    "/auth": { target: "http://localhost:3000", changeOrigin: true }, // copre /auth/google
  },
  },

  define: {
    "import.meta.env.VITE_BACKEND_URL": JSON.stringify(
      process.env.VITE_BACKEND_URL || "http://localhost:3000"
    ),
  },

  build: { outDir: "dist" },
});
