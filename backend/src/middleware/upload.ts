/**
 * ============================================================================
 * FILE UPLOAD MIDDLEWARE — Configures multer for handling file uploads
 * ============================================================================
 *
 * WHAT IS MIDDLEWARE?
 * In Express, middleware is a function that sits between the incoming request
 * and your route handler. It can inspect, modify, or reject requests before
 * they reach your code. Think of it as a security checkpoint at an airport:
 * your request goes through the checkpoint (middleware) before reaching
 * the gate (route handler).
 *
 * WHAT IS MULTER?
 * When a browser uploads a file, it sends the data in a special format called
 * "multipart/form-data". Express's built-in JSON parser can't handle this.
 * Multer is a middleware specifically designed to:
 *   1. Parse the multipart form data from the request
 *   2. Save the uploaded file to disk (or memory)
 *   3. Attach file information (name, size, path) to the request object
 *
 * After multer runs, your route handler can access the uploaded file's info
 * via `req.file` (for single file uploads) or `req.files` (for multiple).
 *
 * STORAGE OPTIONS:
 * - MemoryStorage: keeps the file in RAM as a Buffer (good for small files
 *   that you'll immediately process, like image thumbnails)
 * - DiskStorage: writes the file directly to the filesystem (good for larger
 *   files — which is what we need for a file sharing app)
 * ============================================================================
 */

import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";

/**
 * Configure WHERE and HOW files are saved to disk.
 *
 * multer.diskStorage() takes an object with two functions:
 * - destination: WHERE to save the file (which directory)
 * - filename: WHAT to name the file on disk
 *
 * Both functions receive (req, file, callback). The callback pattern
 * `cb(error, value)` is a Node.js convention: first argument is an error
 * (null if no error), second is the result value.
 */
const storage = multer.diskStorage({
  /**
   * Set the upload directory to "./uploads" (relative to where the server runs).
   * All uploaded files will be saved in this single directory.
   *
   * In a production app, you might organize files into subdirectories
   * (by date, by user, etc.) or use cloud storage like AWS S3.
   */
  destination(_req, _file, cb) {
    cb(null, "./uploads");
  },

  /**
   * Generate a unique filename to prevent collisions.
   *
   * If two users upload "report.pdf" at the same time, we can't save both
   * with the same name. So we use a UUID (Universally Unique Identifier)
   * as the filename, preserving only the original file extension.
   *
   * Example: "report.pdf" → "a1b2c3d4-e5f6-7890-abcd-ef1234567890.pdf"
   *
   * path.extname() extracts the file extension including the dot:
   *   path.extname("photo.jpg")    → ".jpg"
   *   path.extname("archive.tar.gz") → ".gz"
   *   path.extname("README")       → ""
   */
  filename(_req, file, cb) {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

/**
 * Create the multer middleware instance with our storage configuration.
 *
 * LIMITS:
 * - fileSize: Maximum file size in bytes. 50 * 1024 * 1024 = 52,428,800 bytes = 50 MB.
 *   If a user tries to upload a file larger than this, multer will reject it
 *   with a "LIMIT_FILE_SIZE" error BEFORE the entire file is uploaded,
 *   saving bandwidth and disk space.
 *
 * The math: 50 (megabytes) × 1024 (KB per MB) × 1024 (bytes per KB) = bytes
 *
 * HOW TO USE THIS IN A ROUTE:
 *   upload.single('file')  → expects ONE file in a form field named "file"
 *   upload.array('files')  → expects MULTIPLE files in a field named "files"
 *   upload.none()          → expects NO files (just text fields)
 */
export const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB maximum file size
  },
});
