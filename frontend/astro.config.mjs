import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  integrations: [react()],
  server: { port: 4321 },
  vite: {
    server: {
      proxy: {
        "/api": {
          target: "http://127.0.0.1:3003",
          changeOrigin: true,
          headers: { origin: "http://localhost:4321" },
        },
      },
    },
    plugins: [tailwindcss()],
  },
});
