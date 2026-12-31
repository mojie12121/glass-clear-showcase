import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dev stays at the root; build and preview use the GitHub Pages project path.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/glass-clear-showcase/' : '/',
  plugins: [react()],
}))
