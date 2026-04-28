/**
 * ============================================================================
 * EXPRESS APPLICATION — Wires together middleware and routes
 * ============================================================================
 *
 * This file creates and configures the Express application. It's separate from
 * index.ts (which starts the server) for a good reason:
 *
 * SEPARATION OF CONCERNS:
 * - app.ts defines WHAT the application does (middleware, routes, error handling)
 * - index.ts defines HOW it runs (which port, startup logic)
 *
 * This separation makes the app easier to test: in tests, you can import the app
 * and make requests to it without actually starting a server on a port.
 *
 * MIDDLEWARE ORDER MATTERS!
 * Express processes middleware in the order you register them. The request flows
 * through each middleware like water through a pipe:
 *
 *   Request → cors() → json() → routes → error handler → Response
 *
 * If you put the route BEFORE json(), req.body would always be undefined.
 * If you put cors() AFTER the routes, cross-origin requests would be blocked.
 * ============================================================================
 */

import express from "express";
import cors from "cors";

import filesRouter from "./routes/files.js";

/**
 * Create a new Express application.
 *
 * express() returns an "app" object with methods like .use(), .get(), .post(), etc.
 * This object IS the application — it holds all middleware, routes, and settings.
 */
const app = express();

/**
 * ─── MIDDLEWARE REGISTRATION ─────────────────────────────────────────────────
 * app.use() registers middleware that runs on EVERY request (regardless of URL).
 * Order matters! Each middleware runs in the order it was registered.
 */

/**
 * CORS Middleware — Cross-Origin Resource Sharing
 *
 * WHAT IS CORS?
 * Browsers have a security feature called the "Same-Origin Policy" that blocks
 * web pages from making requests to a different domain/port. Without CORS:
 *
 *   Frontend on http://localhost:5173 ──X──> Backend on http://localhost:3000
 *                                     BLOCKED by browser!
 *
 * The cors() middleware adds HTTP headers to responses that tell the browser:
 * "It's okay, this server allows requests from other origins."
 *
 * In development, the frontend (port 5173) and backend (port 3000) are different
 * "origins" because they're on different ports. In production, they'd typically
 * be served from the same domain, making CORS unnecessary.
 *
 * The Vite proxy (configured in vite.config.ts) also solves this during development
 * by routing /api requests through the same port. We keep cors() as a safety net
 * and for when the frontend is served from a different server.
 */
app.use(cors());

/**
 * JSON Body Parser
 *
 * Parses incoming request bodies that have Content-Type: application/json.
 * After this middleware runs, req.body will contain the parsed JSON object.
 *
 * Example: If a client sends POST with body '{"name": "test"}',
 * after this middleware, req.body = { name: "test" }
 *
 * NOTE: This does NOT handle file uploads (multipart/form-data).
 * That's handled by multer in our upload middleware.
 */
app.use(express.json());

/**
 * ─── ROUTE MOUNTING ──────────────────────────────────────────────────────────
 *
 * app.use(path, router) mounts a router at a specific URL prefix.
 * All routes defined in filesRouter will be prefixed with "/api/files":
 *
 *   Router's "/"           → becomes "/api/files"
 *   Router's "/:id"        → becomes "/api/files/:id"
 *   Router's "/:id/download" → becomes "/api/files/:id/download"
 *
 * WHY prefix with "/api/"?
 * This is a common convention that separates API endpoints from other routes
 * (like serving static files or HTML pages). It makes it clear which URLs are
 * for the API and which are for the frontend.
 */
app.use("/api/files", filesRouter);

/**
 * ─── ERROR HANDLING MIDDLEWARE ───────────────────────────────────────────────
 *
 * Express error handling middleware has FOUR parameters: (err, req, res, next).
 * This is how Express distinguishes error handlers from regular middleware.
 * If a route or middleware calls next(error), Express skips all remaining
 * non-error middleware and jumps directly to this error handler.
 *
 * Common errors that might reach here:
 * - Multer file size limit exceeded (code: 'LIMIT_FILE_SIZE')
 * - JSON parse errors (malformed request body)
 * - Unexpected errors thrown in route handlers
 *
 * WHY log the error?
 * In production, you'd send errors to a monitoring service (like Sentry).
 * console.error is fine for development — it helps you debug issues.
 *
 * WHY return 500?
 * HTTP 500 means "Internal Server Error" — something went wrong on the server.
 * We don't expose the actual error message to the client for security reasons
 * (it might contain sensitive info like file paths or database details).
 * We DO include it here for educational purposes — in production, you'd send
 * a generic "Something went wrong" message instead.
 */
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled error:", err.message);

  // Check for multer-specific errors (file too large, wrong field name, etc.)
  if (err.message === "File too large") {
    res.status(413).json({
      error: "File too large. Maximum file size is 50MB.",
    });
    return;
  }

  // Generic error response for everything else
  res.status(500).json({
    error: "Internal server error. Something went wrong on the server.",
    details: err.message, // Include in development; remove in production
  });
});

export default app;
