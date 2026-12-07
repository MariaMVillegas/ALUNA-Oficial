import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  integrations: [react()],
  server: { port: 3003 },
  vite: {
    plugins: [tailwindcss()],
  },
});
