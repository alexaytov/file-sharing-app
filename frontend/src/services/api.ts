/**
 * ============================================================================
 * API SERVICE — All communication with the backend
 * ============================================================================
 *
 * This module centralizes all HTTP requests to the backend API. Instead of
 * spreading fetch() calls throughout your components, you import functions
 * from here. This pattern is called a "service layer" and has several benefits:
 *
 * 1. SINGLE SOURCE OF TRUTH: If the API URL changes, you update it in ONE place
 * 2. CONSISTENT ERROR HANDLING: All requests handle errors the same way
 * 3. TESTABILITY: You can mock this module in tests without mocking fetch globally
 * 4. SEPARATION OF CONCERNS: Components handle UI, this module handles HTTP
 *
 * WE USE THE FETCH API (not Axios or other libraries) because:
 * - fetch() is built into every modern browser — no extra dependency needed
 * - It's a fundamental web API that every developer should understand
 * - For simple REST APIs like ours, fetch is perfectly sufficient
 *
 * ASYNC/AWAIT:
 * All functions here use async/await, which is syntactic sugar for Promises.
 * A Promise represents a value that will be available in the future (like
 * an HTTP response that hasn't arrived yet). async/await lets you write
 * asynchronous code that READS like synchronous code:
 *
 *   // With Promises (harder to read):
 *   fetch(url).then(res => res.json()).then(data => console.log(data));
 *
 *   // With async/await (reads like synchronous code):
 *   const res = await fetch(url);
 *   const data = await res.json();
 *   console.log(data);
 * ============================================================================
 */

import { FileInfo } from "../types/index.ts";

/**
 * Base URL for all API requests.
 *
 * This is a RELATIVE URL (starts with "/" instead of "http://").
 * Relative URLs are resolved against the current page's origin:
 *   - In development: http://localhost:5173 + /api/files → Vite proxy → backend
 *   - In production: https://yourdomain.com + /api/files → backend
 *
 * Using relative URLs means this code works in ANY environment without changes.
 */
const API_BASE = "/api/files";

/**
 * Fetch the list of all uploaded files from the server.
 *
 * HOW FETCH WORKS:
 * 1. fetch() sends an HTTP request and returns a Promise<Response>
 * 2. The Response object contains status, headers, and the body
 * 3. response.json() reads the body and parses it as JSON (returns another Promise)
 *
 * IMPORTANT: fetch() does NOT throw an error for HTTP error status codes (4xx, 5xx)!
 * It only throws for network failures (server unreachable, DNS error, etc.).
 * You must manually check response.ok (true for 200-299 status codes).
 * This is a common gotcha — Axios throws automatically on error status codes,
 * but fetch does not.
 */
export async function fetchFiles(): Promise<FileInfo[]> {
  const response = await fetch(API_BASE);

  // response.ok is true when the HTTP status code is 200-299 (success range)
  if (!response.ok) {
    throw new Error(`Failed to fetch files: ${response.status} ${response.statusText}`);
  }

  // Parse the JSON response body into a JavaScript array of FileInfo objects
  // The `as FileInfo[]` tells TypeScript the shape of the parsed JSON
  return response.json() as Promise<FileInfo[]>;
}

/**
 * Upload a file to the server.
 *
 * FILES AND FORMDATA:
 * You can't send a file as JSON — JSON only supports text, numbers, booleans,
 * arrays, and objects. Files are binary data (raw bytes).
 *
 * FormData is a special browser API for building "multipart/form-data" payloads,
 * which CAN include binary files alongside text fields. It's the standard way
 * to upload files over HTTP.
 *
 * WHY WE DON'T SET Content-Type:
 * Normally when sending JSON, you set: headers: { 'Content-Type': 'application/json' }
 * But for FormData, you must NOT set Content-Type manually! The browser sets it
 * automatically AND includes a "boundary" string that separates the parts:
 *   Content-Type: multipart/form-data; boundary=----WebKitFormBoundary7MA4YWxkTrZu0gW
 *
 * If you set Content-Type yourself, the boundary will be missing and the server
 * won't be able to parse the request. This is a very common mistake.
 *
 * @param file - The File object from an <input type="file"> or drag-and-drop event
 */
export async function uploadFile(file: File): Promise<FileInfo> {
  // Create a FormData object and append the file under the field name "file"
  // This field name MUST match what multer expects on the backend: upload.single('file')
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(API_BASE, {
    method: "POST", // POST = create a new resource
    body: formData, // The browser handles encoding this as multipart/form-data
    // NOTE: Do NOT set Content-Type header — the browser must set it with the boundary!
  });

  if (!response.ok) {
    // Try to get the error message from the response body
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.error || `Upload failed: ${response.status} ${response.statusText}`
    );
  }

  // The server returns the newly created file metadata (with the generated ID)
  return response.json() as Promise<FileInfo>;
}

/**
 * Trigger a file download in the browser.
 *
 * DOWNLOAD TECHNIQUE: "Invisible anchor click"
 * Browsers download files when you click a link with a `download` attribute
 * or when the server sends a Content-Disposition: attachment header.
 *
 * We create an invisible <a> element, set its href to the download URL,
 * programmatically click it, and then remove it. This triggers the browser's
 * native download behavior without navigating away from the page.
 *
 * WHY NOT USE fetch()?
 * If we fetched the file with fetch(), we'd receive the binary data in JavaScript
 * and would need to create a Blob URL to trigger the download. That loads the
 * entire file into browser memory, which fails for large files.
 * The anchor approach lets the browser handle the download natively with
 * streaming — it writes directly to disk without buffering in memory.
 *
 * @param id - The file ID to download
 * @param filename - The original filename (used if Content-Disposition is not set)
 */
export function downloadFile(id: string, filename: string): void {
  // Create an invisible anchor element
  const link = document.createElement("a");
  link.href = `${API_BASE}/${id}/download`;
  link.download = filename; // Suggests a filename to the browser
  link.style.display = "none"; // Make it invisible

  // Add to the DOM, click, and immediately remove
  // (must be in DOM for click() to work in some browsers)
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Delete a file from the server.
 *
 * HTTP DELETE requests typically don't have a body — the resource to delete
 * is identified by the URL itself (/api/files/[id]).
 *
 * We return void (nothing) because after deletion, there's no meaningful data
 * to return. The component will refresh the file list separately.
 *
 * @param id - The file ID to delete
 */
export async function deleteFile(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.error || `Delete failed: ${response.status} ${response.statusText}`
    );
  }
}
