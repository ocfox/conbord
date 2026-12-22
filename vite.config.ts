import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  plugins: [tailwindcss(), svelte()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/version": "http://127.0.0.1:9090",
      "/configs": "http://127.0.0.1:9090",
      "/proxies": "http://127.0.0.1:9090",
      "/group": "http://127.0.0.1:9090",
      "/rules": "http://127.0.0.1:9090",
      "/providers": "http://127.0.0.1:9090",
      "/cache": "http://127.0.0.1:9090",
      "/dns": "http://127.0.0.1:9090",
      "/connections": {
        target: "http://127.0.0.1:9090",
        ws: true,
      },
      "/traffic": {
        target: "http://127.0.0.1:9090",
        ws: true,
      },
      "/memory": {
        target: "http://127.0.0.1:9090",
        ws: true,
      },
      "/logs": {
        target: "http://127.0.0.1:9090",
        ws: true,
      },
    },
  },
});
