import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";

export default defineConfig({
  plugins: [
    vue(),
    ViteImageOptimizer({
      jpg: {
        quality: 80,
      },
      png: {
        quality: 60,
      },
      svg: {
        quality: 30,
      },
    }),
  ],
  server: {
    // In dev, proxy API requests to the local Cloudflare Pages Functions dev server (wrangler)
    // so you can keep using Vite on :5173.
    proxy: {
      "/api": {
        target: "http://localhost:8788",
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
