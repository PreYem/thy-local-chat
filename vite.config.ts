import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const allowedHosts = ["dill-maker-unpledged.ngrok-free.dev"];

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  server: {
    port: 24817,
    strictPort: true,
    allowedHosts: allowedHosts,
  },
  preview: {
    port: 24417,
    strictPort: true,
    allowedHosts: allowedHosts,
  },
});