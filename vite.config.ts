import { defineConfig } from 'vite'

// https://vitejs.dev/config/
export default defineConfig({
  // Set base to '/' for S3 deployment
  // If deploying to a subdirectory, change this to match your S3 bucket path
  // e.g., base: '/countdown-timer/'
  base: '/',

  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // Generate sourcemaps for debugging (optional, can be disabled for production)
    sourcemap: false,
    // Optimize for modern browsers
    target: 'es2015',
    // Minify output using esbuild (default, no additional dependencies needed)
    minify: 'esbuild',
  },

  // Preview server configuration (for testing build locally)
  preview: {
    port: 4173,
    strictPort: false,
  },
})
