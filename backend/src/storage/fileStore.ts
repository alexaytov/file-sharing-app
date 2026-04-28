/**
 * ============================================================================
 * FILE STORE — In-memory storage for file metadata
 * ============================================================================
 *
 * This module stores file metadata (name, size, upload date, etc.) in a simple
 * JavaScript array. This is the "database" of our application.
 *
 * ⚠️ IMPORTANT LIMITATION: Because this is stored in memory (RAM), all data
 * is LOST when the server restarts. In a real production application, you would
 * use a database like PostgreSQL, MongoDB, or SQLite to persist data to disk.
 * We use in-memory storage here to keep things simple and focus on learning
 * the REST API patterns without the complexity of database setup.
 *
 * DESIGN PATTERN: "Module-level encapsulation"
 * The `files` array is NOT exported — it's private to this module. Instead,
 * we export functions that operate on it (getAllFiles, getFileById, etc.).
 * This is similar to the concept of "encapsulation" in object-oriented programming:
 * outside code can only interact with the data through controlled functions,
 * preventing accidental corruption of the array.
 *
 * These four functions represent the four CRUD operations:
 *   C - Create → addFile()
 *   R - Read   → getAllFiles(), getFileById()
 *   U - Update → (not needed for our app — files don't change after upload)
 *   D - Delete → removeFile()
 * ============================================================================
 */

import { FileMetadata } from "../types/index.js";

/**
 * The "database" — a plain array stored in the server's memory.
 *
 * We use `let` instead of `const` because the removeFile function reassigns
 * this variable to a new filtered array (more on that below).
 *
 * NOTE: This is module-scoped (not exported), so no other file can directly
 * modify it. All access goes through the exported functions below.
 */
let files: FileMetadata[] = [];

/**
 * Get all files in the store.
 *
 * We return a COPY of the array using the spread operator [...files].
 * Why? If we returned the original array, outside code could accidentally
 * modify it (e.g., by calling .push() or .pop() on the returned reference).
 * Returning a copy prevents this — it's called "defensive copying."
 *
 * Performance note: For a learning project this is fine. In a production app
 * with millions of records, you'd use a real database with pagination instead
 * of copying entire arrays.
 */
export function getAllFiles(): FileMetadata[] {
  return [...files];
}

/**
 * Find a file by its unique ID.
 *
 * Array.find() iterates through the array and returns the FIRST element
 * where the callback returns true. If no element matches, it returns undefined.
 *
 * The return type `FileMetadata | undefined` tells TypeScript (and the developer)
 * that this function might not find a file — the caller MUST handle the undefined case.
 * This is one of the big benefits of TypeScript: it forces you to think about edge cases.
 */
export function getFileById(id: string): FileMetadata | undefined {
  return files.find((file) => file.id === id);
}

/**
 * Add a new file to the store.
 *
 * Array.push() adds the element to the END of the array and modifies it in place.
 * This is our "Create" operation.
 */
export function addFile(file: FileMetadata): void {
  files.push(file);
}

/**
 * Remove a file from the store by its ID.
 *
 * Returns true if the file was found and removed, false if it didn't exist.
 * The caller can use this boolean to decide what HTTP status code to return.
 *
 * We use Array.filter() which creates a NEW array containing only elements
 * where the callback returns true. So `file.id !== id` keeps everything
 * EXCEPT the file we want to delete.
 *
 * ALTERNATIVE APPROACH: We could use Array.findIndex() + Array.splice() to
 * remove the element in place. The filter approach is more readable but creates
 * a new array each time. For small datasets like ours, readability wins.
 */
export function removeFile(id: string): boolean {
  const originalLength = files.length;

  // Create a new array with all files EXCEPT the one matching the given ID
  files = files.filter((file) => file.id !== id);

  // If the length changed, we successfully removed a file
  return files.length < originalLength;
}
