/**
 * ============================================================================
 * FileItem COMPONENT — Displays a single file with download and delete actions
 * ============================================================================
 *
 * This is a "leaf" component — it doesn't render any other custom components,
 * only basic HTML elements. Leaf components are the building blocks of your UI.
 *
 * COMPONENT PROPS:
 * In React, "props" (properties) are how parent components pass data to children.
 * Think of props as function arguments: the parent calls <FileItem file={...} />
 * and this component receives those values as its props parameter.
 *
 * Props are READ-ONLY — a component must never modify its own props.
 * This is called "unidirectional data flow": data flows DOWN from parent to child,
 * and events (like clicking delete) flow UP via callback functions.
 * ============================================================================
 */

import { useState } from "react";
import { FileInfo } from "../types/index.ts";
import { downloadFile } from "../services/api.ts";

/**
 * Define the props this component accepts.
 *
 * TypeScript interfaces for props serve as documentation AND type safety.
 * If a parent forgets to pass a required prop, TypeScript shows an error
 * at compile time (before the app even runs).
 */
interface FileItemProps {
  /** The file metadata to display */
  file: FileInfo;
  /** Callback function to delete this file — provided by the parent component */
  onDelete: (id: string) => Promise<void>;
}

/**
 * Convert a byte count to a human-readable file size string.
 *
 * Computers measure file sizes in bytes, but humans prefer KB, MB, GB.
 * This function converts by dividing by 1024 repeatedly:
 *   1 KB = 1024 bytes
 *   1 MB = 1024 KB = 1,048,576 bytes
 *   1 GB = 1024 MB = 1,073,741,824 bytes
 *
 * toFixed(1) rounds to 1 decimal place: 1536 bytes → "1.5 KB"
 *
 * WHY 1024 AND NOT 1000?
 * Historically, computer memory used powers of 2 (1024 = 2^10).
 * Some contexts use 1000 (metric/SI units: kB, MB) vs 1024 (binary: KiB, MiB).
 * We use 1024 here as it's the most common convention in file managers.
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  // Math.log(bytes) / Math.log(1024) gives us how many times we can divide by 1024
  // Math.floor rounds down to get the appropriate unit index
  const unitIndex = Math.floor(Math.log(bytes) / Math.log(1024));
  // Clamp to the last unit if the file is extremely large
  const clampedIndex = Math.min(unitIndex, units.length - 1);
  // Divide bytes by 1024^unitIndex to get the value in the appropriate unit
  const value = bytes / Math.pow(1024, clampedIndex);

  return `${value.toFixed(1)} ${units[clampedIndex]}`;
}

/**
 * Convert an ISO 8601 date string to a human-readable local date and time.
 *
 * ISO 8601 format: "2024-01-15T10:30:00.000Z"
 * Output: depends on the user's browser locale, e.g., "1/15/2024, 10:30 AM"
 *
 * toLocaleString() uses the browser's locale settings, so dates are
 * automatically formatted according to the user's country/language.
 * A user in Germany would see "15.1.2024, 10:30" while a US user sees "1/15/2024, 10:30 AM".
 */
function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleString();
}

/**
 * The FileItem component.
 *
 * React components are just functions that return JSX (a syntax that looks
 * like HTML but compiles to React.createElement() calls). When the props
 * or state change, React re-calls this function and updates the DOM
 * efficiently (only changing what actually changed — this is called "reconciliation").
 */
export default function FileItem({ file, onDelete }: FileItemProps) {
  /**
   * useState hook — tracks whether a delete operation is in progress.
   *
   * WHAT IS useState?
   * useState is a React "hook" that gives a component its own piece of state.
   * It returns a pair: [currentValue, setterFunction].
   *
   * When you call the setter (setIsDeleting), React:
   * 1. Updates the state value
   * 2. Re-renders the component (calls this function again)
   * 3. The new render sees the updated value
   *
   * WHY track deleting state?
   * While the delete request is in flight (waiting for the server to respond),
   * we want to:
   * - Disable the delete button (prevent double-clicks)
   * - Show "Deleting..." text so the user knows something is happening
   * This is called "optimistic UX" — providing immediate feedback.
   */
  const [isDeleting, setIsDeleting] = useState(false);

  /**
   * Handle the delete button click.
   *
   * This function:
   * 1. Shows a confirmation dialog (prevents accidental deletions)
   * 2. Sets loading state
   * 3. Calls the parent's onDelete callback
   * 4. Handles any errors that occur
   *
   * window.confirm() shows a browser-native dialog with OK/Cancel buttons.
   * It returns true if the user clicks OK, false if they click Cancel.
   * In a production app, you'd use a custom modal component for better UX.
   */
  async function handleDelete() {
    // Ask the user to confirm before deleting — this is a destructive action!
    const confirmed = window.confirm(
      `Are you sure you want to delete "${file.originalName}"? This cannot be undone.`
    );

    if (!confirmed) return; // User clicked Cancel — do nothing

    setIsDeleting(true); // Show loading state

    try {
      // Call the parent's delete function (which calls the API)
      await onDelete(file.id);
      // Note: we don't need to update state here because the parent component
      // will refresh the file list, causing this component to unmount (be removed)
    } catch (error) {
      // If deletion fails, show an alert and reset the button
      alert(`Failed to delete file: ${error instanceof Error ? error.message : "Unknown error"}`);
      setIsDeleting(false);
    }
  }

  /**
   * JSX — the HTML-like syntax that describes what this component renders.
   *
   * KEY DIFFERENCES FROM HTML:
   * - className instead of class (because "class" is a reserved word in JavaScript)
   * - onClick instead of onclick (camelCase for all event handlers)
   * - {expression} for dynamic values (JavaScript expressions inside curly braces)
   * - Every tag must be closed (e.g., <br /> not <br>)
   */
  return (
    <div className="file-item">
      {/* File information section */}
      <div className="file-info">
        <span className="file-name">{file.originalName}</span>
        <span className="file-details">
          {formatFileSize(file.size)} &middot; {formatDate(file.uploadedAt)}
        </span>
      </div>

      {/* Action buttons */}
      <div className="file-actions">
        {/*
          DOWNLOAD BUTTON
          We use an <a> tag (anchor) for downloads instead of a <button>.
          The href points directly to the download endpoint. When clicked,
          the browser handles the download natively — no JavaScript needed!

          The download attribute suggests a filename to the browser.
          This is simpler and more reliable than programmatic downloads via fetch().
        */}
        <a
          href={`/api/files/${file.id}/download`}
          download={file.originalName}
          className="btn btn-download"
        >
          Download
        </a>

        {/*
          DELETE BUTTON
          disabled={isDeleting} prevents clicks while a deletion is in progress.
          A disabled button is both visually greyed out (via CSS) and unclickable.

          The ternary operator (condition ? valueIfTrue : valueIfFalse) is used
          to show different text based on the isDeleting state.
        */}
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="btn btn-delete"
        >
          {isDeleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </div>
  );
}
