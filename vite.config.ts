import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "docs",
    emptyOutDir: false,
  },
  server: {
    port: 5180,
    strictPort: false,
    open: true,
  },
});
