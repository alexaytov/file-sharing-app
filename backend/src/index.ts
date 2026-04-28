/**
 * ============================================================================
 * SERVER ENTRY POINT — Starts the Express HTTP server
 * ============================================================================
 *
 * This is the file that gets executed when you run `npm run dev` or `npm start`.
 * Its responsibilities are minimal:
 *   1. Ensure required directories exist
 *   2. Start the HTTP server on a specific port
 *
 * WHY IS THIS SEPARATE FROM app.ts?
 * Separating "what the app does" from "how it starts" is a common pattern
 * that enables better testing. In tests, you can import the app and make
 * requests to it without actually binding to a network port. This avoids
 * port conflicts when running multiple tests in parallel.
 *
 * WHAT IS A PORT?
 * A port is a number (0-65535) that identifies a specific program on a computer.
 * When you visit http://localhost:3000, your browser connects to whatever program
 * is "listening" on port 3000. Multiple programs can run simultaneously on
 * different ports (e.g., backend on 3000, frontend on 5173).
 *
 * Common ports: 80 (HTTP), 443 (HTTPS), 3000 (dev servers), 5432 (PostgreSQL)
 * ============================================================================
 */

import fs from "fs";
import app from "./app.js";

/**
 * The port the server will listen on.
 *
 * In production, you'd typically read this from an environment variable:
 *   const PORT = process.env.PORT || 3000;
 *
 * Environment variables let you configure the app differently per deployment
 * without changing code (e.g., port 3000 locally, port 8080 on the server).
 * We hardcode it here for simplicity.
 */
const PORT = 3000;

/**
 * Ensure the uploads directory exists before the server starts accepting files.
 *
 * fs.mkdirSync() creates a directory synchronously (blocks until done).
 * The { recursive: true } option means:
 *   - If the directory already exists → do nothing (no error)
 *   - If parent directories are missing → create them too
 *
 * We do this at startup because:
 *   1. Multer will crash if the destination directory doesn't exist
 *   2. The uploads/ directory is in .gitignore, so it won't be in the repo
 *   3. After a fresh clone, this ensures the app works without manual setup
 *
 * WHY synchronous (mkdirSync) instead of async (mkdir)?
 * At startup, we WANT to block — the server shouldn't start accepting requests
 * until the uploads directory is ready. During normal operation (in route handlers),
 * we'd use async operations to avoid blocking the event loop.
 */
fs.mkdirSync("./uploads", { recursive: true });

/**
 * Start the HTTP server.
 *
 * app.listen() does two things:
 *   1. Creates an HTTP server and binds it to the specified port
 *   2. Starts accepting incoming TCP connections
 *
 * The callback function runs once the server is ready to accept connections.
 * Until this callback fires, the server is NOT yet ready for requests.
 *
 * WHAT HAPPENS UNDER THE HOOD:
 * When a request arrives at port 3000, the operating system's TCP stack accepts
 * the connection, and Node.js's event loop passes it to Express, which runs it
 * through the middleware chain defined in app.ts.
 */
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════╗
║  📁 File Sharing Server is running!                  ║
║                                                      ║
║  Local:   http://localhost:${PORT}                    ║
║  API:     http://localhost:${PORT}/api/files          ║
║                                                      ║
║  Try it with curl:                                   ║
║  curl http://localhost:${PORT}/api/files              ║
╚══════════════════════════════════════════════════════╝
  `);
});
