/**
 * ============================================================================
 * FILE ROUTES — All REST API endpoints for file operations
 * ============================================================================
 *
 * This file defines the four API endpoints that make up our file sharing service.
 * Together, they form a complete REST (Representational State Transfer) API:
 *
 *   POST   /api/files              → Upload a new file (CREATE)
 *   GET    /api/files              → List all uploaded files (READ all)
 *   GET    /api/files/:id/download → Download a specific file (READ one)
 *   DELETE /api/files/:id          → Delete a specific file (DELETE)
 *
 * REST PRINCIPLES:
 * 1. Resources are identified by URLs (/api/files, /api/files/123)
 * 2. HTTP methods define the action (GET=read, POST=create, DELETE=remove)
 * 3. Responses use standard HTTP status codes (200, 201, 404, 500)
 * 4. Data is exchanged as JSON (except file downloads which are binary)
 *
 * WHAT IS A ROUTER?
 * Express Router is a mini-application that handles a group of related routes.
 * We define routes here with relative paths (e.g., "/" and "/:id"), and in
 * app.ts we mount this router at "/api/files". So "/" here becomes "/api/files"
 * and "/:id" becomes "/api/files/:id" in the full URL.
 * ============================================================================
 */

import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import path from "path";
import fs from "fs";

import { upload } from "../middleware/upload.js";
import { addFile, getAllFiles, getFileById, removeFile } from "../storage/fileStore.js";
import { FileMetadata } from "../types/index.js";

/**
 * Create a new Router instance.
 * A Router is like a mini Express app — it can have its own middleware and routes,
 * but it doesn't listen on a port by itself. It gets "mounted" onto the main app.
 */
const router = Router();

/**
 * ─── POST / (Upload a file) ─────────────────────────────────────────────────
 *
 * This endpoint handles file uploads. Here's the complete flow:
 *
 * 1. Client sends a POST request with the file in multipart/form-data format
 * 2. The `upload.single('file')` middleware intercepts the request:
 *    - Parses the multipart data
 *    - Saves the file to the uploads/ directory with a UUID filename
 *    - Attaches file info to `req.file`
 * 3. Our handler runs AFTER multer finishes:
 *    - Creates a metadata object with a unique ID
 *    - Stores the metadata in our in-memory store
 *    - Returns the metadata as JSON with HTTP 201 (Created)
 *
 * The `upload.single('file')` argument means:
 * - .single() = expect exactly ONE file
 * - 'file' = the form field name the client uses to send the file
 *   (the frontend's FormData must use: formData.append('file', theFile))
 *
 * WHY 201 AND NOT 200?
 * HTTP 201 means "Created" — it tells the client that a new resource was
 * successfully created on the server. 200 just means "OK" (generic success).
 * Using specific status codes helps clients (and developers) understand
 * exactly what happened without parsing the response body.
 */
router.post("/", upload.single("file"), (req: Request, res: Response) => {
  // After multer processes the upload, req.file contains information about the saved file.
  // If no file was provided in the request, req.file will be undefined.
  if (!req.file) {
    res.status(400).json({ error: "No file provided. Send a file in the 'file' form field." });
    return;
  }

  // Create a metadata object to track this file in our store.
  // We use a new UUID as the file's ID (separate from the filename UUID).
  const fileMetadata: FileMetadata = {
    id: uuidv4(),
    originalName: req.file.originalname, // The name from the user's computer
    storedName: req.file.filename,       // The UUID-based name we saved to disk
    mimeType: req.file.mimetype,         // e.g., "application/pdf"
    size: req.file.size,                 // Size in bytes
    uploadedAt: new Date().toISOString(), // Current time in ISO 8601 format
  };

  // Save the metadata to our in-memory store
  addFile(fileMetadata);

  // Return the metadata to the client so it knows the upload succeeded
  // and can display the file information (name, size, ID for future operations)
  res.status(201).json(fileMetadata);
});

/**
 * ─── GET / (List all files) ──────────────────────────────────────────────────
 *
 * Returns a JSON array of all uploaded file metadata.
 *
 * This is the simplest endpoint — no parameters, no file handling.
 * It just reads from the store and returns the result.
 *
 * STATELESS: Each request is independent — the server doesn't "remember"
 * who called this endpoint before. It simply returns the current state
 * of the files array every time it's called. This is a core REST principle.
 *
 * JSON SERIALIZATION: When we pass a JavaScript object/array to res.json(),
 * Express automatically:
 *   1. Converts it to a JSON string (JSON.stringify)
 *   2. Sets the Content-Type header to "application/json"
 *   3. Sends the response to the client
 */
router.get("/", (_req: Request, res: Response) => {
  const files = getAllFiles();
  res.json(files);
});

/**
 * ─── GET /:id/download (Download a file) ─────────────────────────────────────
 *
 * Sends the actual file bytes to the client for download.
 *
 * ROUTE PARAMETERS:
 * The `:id` in the route path is a "route parameter" — it matches any string
 * in that position of the URL. Express extracts it and puts it in req.params.
 * Example: GET /api/files/abc-123/download → req.params.id = "abc-123"
 *
 * CONTENT-DISPOSITION HEADER:
 * This special HTTP header tells the browser how to handle the response:
 * - "attachment" means "download this, don't display it"
 * - "filename=..." tells the browser what to name the downloaded file
 * Without this header, the browser might try to display the file (e.g., images)
 * instead of downloading it.
 *
 * path.resolve() vs path.join():
 * - path.join() just concatenates path segments: path.join('a', 'b') → 'a/b'
 * - path.resolve() creates an ABSOLUTE path from the current working directory
 * We need an absolute path because res.sendFile() requires one for security.
 */
router.get("/:id/download", (req: Request, res: Response) => {
  const { id } = req.params;

  // Look up the file metadata by ID
  const file = getFileById(id);

  // If no file with this ID exists, return 404 (Not Found)
  if (!file) {
    res.status(404).json({ error: "File not found. The ID may be incorrect or the file was deleted." });
    return;
  }

  // Build the full filesystem path to the stored file
  const filePath = path.resolve("./uploads", file.storedName);

  // Verify the file still exists on disk (it could have been manually deleted)
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "File data missing from server. The file metadata exists but the actual file is gone." });
    return;
  }

  // Set the Content-Disposition header so the browser downloads with the ORIGINAL name.
  // Even though we stored it as a UUID, the user gets their original filename back.
  res.setHeader("Content-Disposition", `attachment; filename="${file.originalName}"`);

  // Send the file to the client. Express handles streaming the file efficiently —
  // it doesn't load the entire file into memory at once, which matters for large files.
  res.sendFile(filePath);
});

/**
 * ─── DELETE /:id (Delete a file) ─────────────────────────────────────────────
 *
 * Removes a file from both the filesystem AND the metadata store.
 *
 * IMPORTANT: We must clean up BOTH places:
 * 1. The actual file on disk (in uploads/)
 * 2. The metadata in our store (in-memory array)
 *
 * If we only deleted the metadata, the file would remain on disk taking up space
 * (this is called a "zombie file" or "orphaned file"). If we only deleted the file
 * from disk, the metadata would still list it and downloads would fail.
 *
 * ERROR HANDLING STRATEGY:
 * We try to delete the file from disk first. If that fails (e.g., permission error),
 * we still try to remove the metadata so the user doesn't see a broken entry.
 * In a production app, you might want a more sophisticated cleanup strategy
 * (like a background job that reconciles metadata with actual files).
 *
 * WHY NOT 204?
 * HTTP 204 (No Content) is commonly used for DELETE responses since there's
 * "nothing to return." However, we return 200 with a JSON message because
 * it's more educational — the frontend can display the success message.
 */
router.delete("/:id", (req: Request, res: Response) => {
  const { id } = req.params;

  // Look up the file to get its stored filename (needed to delete from disk)
  const file = getFileById(id);

  if (!file) {
    res.status(404).json({ error: "File not found. Nothing to delete." });
    return;
  }

  // Step 1: Delete the actual file from the filesystem
  const filePath = path.resolve("./uploads", file.storedName);

  try {
    // fs.unlinkSync() deletes a file. "unlink" is the POSIX term for removing
    // a filesystem entry (it "unlinks" the filename from the file data on disk).
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    // Log the error but continue — we still want to clean up the metadata.
    // In production, you might want to report this to an error tracking service.
    console.error(`Warning: Could not delete file from disk: ${filePath}`, error);
  }

  // Step 2: Remove the metadata from our in-memory store
  removeFile(id);

  res.json({ message: `File "${file.originalName}" deleted successfully.` });
});

export default router;
