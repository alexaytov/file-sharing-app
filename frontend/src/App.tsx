/**
 * ============================================================================
 * App COMPONENT — Root component that manages application state
 * ============================================================================
 *
 * This is the top-level component of the application. It is responsible for:
 *   1. Storing the application state (list of files, loading, errors)
 *   2. Fetching data from the API when the app loads
 *   3. Passing data and callbacks to child components
 *   4. Composing the UI layout from smaller components
 *
 * REACT'S UNIDIRECTIONAL DATA FLOW:
 *
 *                    ┌─────────────────────┐
 *                    │        App          │
 *                    │  (state: files[])   │
 *                    └─────────┬───────────┘
 *                    data ↓         ↓ data + callbacks
 *           ┌────────────────┐  ┌──────────────┐
 *           │   FileUpload   │  │   FileList   │
 *           │  (calls onUpload)  │  │              │
 *           └────────────────┘  └──────┬───────┘
 *                                       ↓ data + callback
 *                                ┌──────────────┐
 *                                │   FileItem   │
 *                                │ (calls onDelete)
 *                                └──────────────┘
 *
 * Data flows DOWN as props. Events flow UP as callback functions.
 * Only App modifies the state — children communicate changes by calling
 * the callbacks that App provided to them.
 *
 * This is called "lifting state up" — the state lives in the highest component
 * that needs it, and is passed down to components that display or modify it.
 * ============================================================================
 */

import { useState, useEffect } from "react";

import FileUpload from "./components/FileUpload.tsx";
import FileList from "./components/FileList.tsx";
import { fetchFiles, uploadFile, deleteFile } from "./services/api.ts";
import { FileInfo } from "./types/index.ts";

import "./App.css";

export default function App() {
  /**
   * ─── APPLICATION STATE ───────────────────────────────────────────────────
   *
   * useState is a React Hook that lets you add state to function components.
   * Each useState call creates an independent piece of state with:
   *   - A current value (first element of the returned array)
   *   - A setter function to update it (second element)
   *
   * When you call a setter, React:
   *   1. Schedules a re-render of this component
   *   2. On re-render, useState returns the NEW value
   *   3. React updates the DOM to reflect the changes
   *
   * NAMING CONVENTION: [thing, setThing] is the standard React naming pattern.
   */

  // The list of files received from the API
  const [files, setFiles] = useState<FileInfo[]>([]);

  // Whether we're currently loading data from the API
  const [loading, setLoading] = useState(true);

  // Error message to display (null means no error)
  const [error, setError] = useState<string | null>(null);

  /**
   * ─── DATA FETCHING ON MOUNT ──────────────────────────────────────────────
   *
   * useEffect is a React Hook for "side effects" — operations that happen
   * OUTSIDE of rendering, such as:
   *   - Fetching data from an API
   *   - Setting up event listeners
   *   - Modifying the document title
   *
   * useEffect(() => { ... }, []) means:
   *   - The function runs AFTER the component first renders (mounts)
   *   - The empty array [] means it only runs ONCE (on mount)
   *   - If we omitted the array, it would run after EVERY render (bad for API calls!)
   *   - If we put variables in the array [x], it would run when x changes
   *
   * WHY NOT FETCH IN THE COMPONENT BODY?
   * The component body runs on every render. If we fetched there, every state
   * change would trigger a new API call, which would set state, which would
   * trigger another render, creating an infinite loop. useEffect prevents this
   * by controlling WHEN the effect runs.
   *
   * ASYNC IN useEffect:
   * useEffect's callback function cannot be async directly (it must return void
   * or a cleanup function, not a Promise). So we define an async function inside
   * and immediately call it. This is a standard React pattern.
   */
  useEffect(() => {
    // Define an async function inside useEffect
    async function loadFiles() {
      try {
        setLoading(true);
        setError(null);

        // Fetch the file list from the backend API
        const fileList = await fetchFiles();
        setFiles(fileList);
      } catch (err) {
        // If the fetch fails (network error, server down, etc.), show an error
        setError(
          err instanceof Error ? err.message : "Failed to load files"
        );
      } finally {
        // Always stop the loading indicator, whether success or failure
        setLoading(false);
      }
    }

    // Call the async function immediately
    loadFiles();
  }, []); // ← Empty dependency array: run only once when component mounts

  /**
   * ─── CALLBACK HANDLERS ───────────────────────────────────────────────────
   *
   * These functions are passed as props to child components.
   * When a child triggers an action (upload, delete), it calls these functions,
   * which update the App's state, causing a re-render with fresh data.
   *
   * WHY REFRESH THE ENTIRE LIST?
   * After an upload or delete, we re-fetch the entire file list from the server.
   * An alternative would be to optimistically update the local state (add/remove
   * the item from the array without re-fetching). We re-fetch because:
   *   1. It's simpler and less error-prone
   *   2. It guarantees the frontend is in sync with the server
   *   3. For a learning project, it's clearer to understand
   * The tradeoff is an extra API call, which is negligible for our use case.
   */

  /**
   * Handle a file upload — called by FileUpload when a file is selected or dropped.
   */
  async function handleUpload(file: File) {
    // Upload the file to the server
    await uploadFile(file);

    // Refresh the file list so the new file appears
    const updatedFiles = await fetchFiles();
    setFiles(updatedFiles);
  }

  /**
   * Handle a file deletion — called by FileItem (via FileList) when delete is clicked.
   */
  async function handleDelete(id: string) {
    // Delete the file from the server
    await deleteFile(id);

    // Refresh the file list so the deleted file disappears
    const updatedFiles = await fetchFiles();
    setFiles(updatedFiles);
  }

  /**
   * ─── RENDER ──────────────────────────────────────────────────────────────
   *
   * The return value is JSX that describes what should appear on screen.
   * React takes this JSX and efficiently updates the actual DOM to match.
   *
   * CONDITIONAL RENDERING:
   * We show different content based on the loading and error states:
   *   - Loading: show a loading message
   *   - Error: show the error message
   *   - Success: show the file list
   *
   * The pattern `{condition && <Element />}` renders Element only when
   * condition is truthy. It's a shorthand for `{condition ? <Element /> : null}`.
   */
  return (
    <div className="app">
      <header className="app-header">
        <h1>File Sharing App</h1>
        <p className="app-subtitle">Upload, share, and manage your files</p>
      </header>

      <main className="app-main">
        {/* File upload area — always visible */}
        <FileUpload onUpload={handleUpload} />

        {/* File list section with loading/error states */}
        <section className="files-section">
          <h2>Uploaded Files</h2>

          {/* Show loading indicator while fetching */}
          {loading && <p className="status-message">Loading files...</p>}

          {/* Show error message if fetch failed */}
          {error && <p className="status-message error">{error}</p>}

          {/* Show file list once loading is complete and no errors */}
          {!loading && !error && (
            <FileList files={files} onDelete={handleDelete} />
          )}
        </section>
      </main>
    </div>
  );
}
