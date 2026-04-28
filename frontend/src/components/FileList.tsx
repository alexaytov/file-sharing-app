/**
 * ============================================================================
 * FileList COMPONENT — Renders the list of uploaded files or an empty state
 * ============================================================================
 *
 * This is a "container" component — its main job is to map over data and render
 * child components (FileItem). It doesn't have its own state; it just receives
 * data from its parent (App) and passes it down.
 *
 * COMPONENT DECOMPOSITION:
 * We could put the file list rendering directly in App.tsx, but separating it
 * into its own component has benefits:
 *   1. App.tsx stays focused on state management, not rendering details
 *   2. FileList can be reused elsewhere (e.g., on different pages)
 *   3. Each component is small and easy to understand
 *   4. React can optimize re-renders more effectively with smaller components
 *
 * This pattern is sometimes called "Smart/Dumb" components or "Container/Presentational":
 * - App (smart): manages state, handles side effects (API calls)
 * - FileList (dumb): receives data, renders it, delegates events
 * ============================================================================
 */

import { FileInfo } from "../types/index.ts";
import FileItem from "./FileItem.tsx";

/**
 * Props for the FileList component.
 */
interface FileListProps {
  /** Array of file metadata to display */
  files: FileInfo[];
  /** Callback to delete a file — passed through to each FileItem */
  onDelete: (id: string) => Promise<void>;
}

/**
 * The FileList component.
 *
 * CONDITIONAL RENDERING:
 * React lets you conditionally render different content based on state.
 * Here we check if the files array is empty and show a helpful message.
 * If not empty, we map each file to a FileItem component.
 *
 * .map() AND THE key PROP:
 * When rendering a list, React needs a way to identify each item so it can
 * efficiently update the DOM when items are added, removed, or reordered.
 * The `key` prop tells React "this is item X" — if the key stays the same
 * between renders, React knows it's the same item and reuses the DOM element.
 *
 * RULES FOR KEYS:
 * 1. Must be unique among siblings (no two items in the same list can have the same key)
 * 2. Must be stable (the same item should always have the same key)
 * 3. Should NOT be the array index (because adding/removing items changes indices)
 *    Exception: if the list never reorders, index is acceptable (but ID is still better)
 *
 * We use file.id as the key because:
 * - It's unique (UUIDs don't collide)
 * - It's stable (a file's ID never changes)
 * - It's meaningful (it identifies the actual file, not just its position)
 */
export default function FileList({ files, onDelete }: FileListProps) {
  // If there are no files, show a friendly empty state message.
  // Early return is a clean way to handle this — the rest of the function
  // doesn't need to worry about the empty case.
  if (files.length === 0) {
    return (
      <div className="empty-state">
        <p>No files uploaded yet.</p>
        <p>Upload a file using the area above to get started!</p>
      </div>
    );
  }

  return (
    <div className="file-list">
      {/*
        Array.map() transforms each element into JSX.
        For each FileInfo object in the files array, we create a <FileItem> component.

        Data flow:
        App passes files[] → FileList maps over them → FileItem renders each one
        User clicks delete → FileItem calls onDelete → FileList passes to App → App calls API
      */}
      {files.map((file) => (
        <FileItem
          key={file.id}     // Unique identifier for React's reconciliation algorithm
          file={file}        // The file data to display
          onDelete={onDelete} // Callback — passed through from App
        />
      ))}
    </div>
  );
}
