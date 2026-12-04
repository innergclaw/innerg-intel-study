import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
const file = (p: string) => fileURLToPath(new URL(p, import.meta.url))
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": file("./") } },
  server: { fs: { strict: true } },
  build: { outDir: "assets/generated", emptyOutDir: true,
    rollupOptions: { input: file("./newsletter.tsx"), output: { entryFileNames: "newsletter.js", assetFileNames: "newsletter[extname]" } },
  },
})
