/**
 * ============================================================================
 * FRONTEND TYPE DEFINITIONS — Data shapes for the React application
 * ============================================================================
 *
 * These interfaces describe the data that flows between the frontend and backend.
 *
 * IMPORTANT: These types should match what the backend API returns!
 * In this simple project, we manually keep them in sync. In a larger project,
 * you might:
 *   1. Share types via a common package (monorepo approach)
 *   2. Auto-generate types from an API schema (OpenAPI/Swagger)
 *   3. Use a full-stack framework that handles this (like tRPC or GraphQL)
 *
 * WHY NOT SHARE THE BACKEND TYPES DIRECTLY?
 * The frontend doesn't need all backend fields. For example, `storedName`
 * (the UUID filename on disk) is an internal backend detail — the frontend
 * never needs to know it. Only exposing what the frontend needs is called
 * the "Interface Segregation Principle."
 * ============================================================================
 */

/**
 * FileInfo represents the data we receive from the API about each uploaded file.
 * This matches the JSON shape returned by GET /api/files and POST /api/files.
 */
export interface FileInfo {
  /** Unique identifier — used to download or delete a specific file */
  id: string;

  /** The original filename as uploaded by the user (e.g., "lecture-notes.pdf") */
  originalName: string;

  /** MIME type — useful for showing file type icons (e.g., "image/png", "application/pdf") */
  mimeType: string;

  /** File size in bytes — we'll convert to KB/MB for display */
  size: number;

  /** ISO 8601 date string — when the file was uploaded */
  uploadedAt: string;
}
