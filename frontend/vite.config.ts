/**
 * ============================================================================
 * VITE CONFIGURATION — Build tool and development server setup
 * ============================================================================
 *
 * WHAT IS VITE?
 * Vite (French for "fast") is a modern build tool for web applications. It does two things:
 *
 * 1. DEVELOPMENT SERVER: Serves your code with Hot Module Replacement (HMR).
 *    When you change a file, only that specific module is updated in the browser
 *    without a full page reload. This makes development incredibly fast.
 *
 * 2. PRODUCTION BUNDLER: Compiles, minifies, and bundles your code into optimized
 *    static files ready for deployment.
 *
 * WHAT IS A PROXY?
 * During development, the frontend runs on port 5173 and the backend on port 3000.
 * When the browser (running the React app) tries to call the backend API, the
 * browser would normally block this because of the Same-Origin Policy (different ports
 * = different origins). The proxy solves this:
 *
 *   Browser (port 5173) → Vite Dev Server (port 5173) → Backend (port 3000)
 *
 * The browser thinks it's talking to port 5173 (same origin), but Vite secretly
 * forwards /api requests to port 3000. This avoids all CORS issues during development.
 *
 * In production, both frontend and backend are typically served from the same domain,
 * making the proxy unnecessary.
 * ============================================================================
 */

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * defineConfig() provides TypeScript type checking and autocomplete for the config.
 * It's a helper function that just returns the object you pass to it — no magic.
 */
export default defineConfig({
  /**
   * PLUGINS
   * The React plugin enables:
   * - JSX transformation (converts <div> syntax to React.createElement calls)
   * - Fast Refresh (React's version of HMR — preserves component state during edits)
   */
  plugins: [react()],

  /**
   * DEVELOPMENT SERVER CONFIGURATION
   */
  server: {
    /**
     * PROXY CONFIGURATION
     *
     * Any request to a URL starting with "/api" will be forwarded to the backend.
     *
     * Example:
     *   fetch("/api/files") from the browser
     *   → Vite intercepts it (because the path starts with "/api")
     *   → Vite forwards it to http://localhost:3000/api/files
     *   → Backend processes it and sends a response
     *   → Vite passes the response back to the browser
     *
     * The browser never knows it was proxied — it just sees a response from localhost:5173.
     */
    proxy: {
      "/api": {
        target: "http://localhost:3000", // Where the backend is running
        changeOrigin: true, // Changes the Origin header to match the target
      },
    },
  },
});
