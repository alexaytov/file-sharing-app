/**
 * ============================================================================
 * TYPE DEFINITIONS — Shared data shapes for the backend
 * ============================================================================
 *
 * In TypeScript, an "interface" defines the SHAPE of an object — what properties
 * it has and what types those properties are. Think of it as a contract:
 * any object that claims to be a FileMetadata MUST have all these fields.
 *
 * WHY define types?
 * 1. The TypeScript compiler catches mistakes at build time (before your code runs)
 * 2. Your editor gives you autocomplete and inline documentation
 * 3. Other developers (and future you) can see exactly what data looks like
 *
 * We define types FIRST because every other file in the backend will use them.
 * ============================================================================
 */

/**
 * FileMetadata represents all the information we store about an uploaded file.
 *
 * Notice that we store BOTH the original file name AND a separate stored name.
 * Why? Because two users might upload files with the same name (e.g., "report.pdf").
 * If we saved them with the original name, the second upload would overwrite the first!
 * So we generate a unique stored name (using UUID) but remember the original name
 * so we can show it to the user and use it when they download the file.
 */
export interface FileMetadata {
  /** Unique identifier for this file (UUID v4 format, e.g., "550e8400-e29b-41d4-a716-446655440000") */
  id: string;

  /** The name the user originally gave the file (e.g., "homework.pdf") */
  originalName: string;

  /**
   * The name we use to store the file on disk (e.g., "550e8400-e29b-41d4-a716-446655440000.pdf").
   * This is a UUID + the original file extension to guarantee uniqueness.
   * This field is an internal detail — we never show it to the user.
   */
  storedName: string;

  /**
   * The MIME type of the file (e.g., "application/pdf", "image/png", "text/plain").
   * MIME types tell the browser what kind of content a file is, so it knows how to handle it.
   * For example, a browser might display an image inline but download a PDF.
   */
  mimeType: string;

  /** File size in bytes. We'll convert this to human-readable format (KB, MB) on the frontend. */
  size: number;

  /**
   * When the file was uploaded, in ISO 8601 format (e.g., "2024-01-15T10:30:00.000Z").
   * ISO 8601 is an international standard for representing dates and times as strings.
   * The "Z" at the end means UTC (Coordinated Universal Time).
   */
  uploadedAt: string;
}
