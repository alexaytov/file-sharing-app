/**
 * ============================================================================
 * FileUpload COMPONENT — Drag-and-drop file upload area
 * ============================================================================
 *
 * This component provides two ways to upload files:
 *   1. DRAG AND DROP: Drag a file from your desktop onto the upload area
 *   2. CLICK TO SELECT: Click the area to open the native file picker dialog
 *
 * HTML5 DRAG AND DROP API:
 * The browser fires a sequence of events when you drag something:
 *   dragenter → dragover (repeats) → drop (or dragleave if you drag away)
 *
 * CRITICAL: You MUST call event.preventDefault() on dragover AND drop events.
 * By default, the browser handles drops by navigating to the dropped file
 * (showing it in the browser tab). preventDefault() stops this default behavior
 * and lets your JavaScript handle the drop instead.
 *
 * THE HIDDEN INPUT PATTERN:
 * <input type="file"> creates an ugly native file picker button that's hard to style.
 * The common workaround: hide the input element and trigger it programmatically
 * when the user clicks on our custom-styled drop zone. The hidden input still
 * works — it just doesn't need to be visible.
 * ============================================================================
 */

import { useState, useRef } from "react";

/**
 * Props for the FileUpload component.
 */
interface FileUploadProps {
  /**
   * Callback function called when the user selects or drops a file.
   * Returns a Promise because the upload is asynchronous (waiting for server response).
   * The parent component (App) provides this function and handles the API call.
   */
  onUpload: (file: File) => Promise<void>;
}

export default function FileUpload({ onUpload }: FileUploadProps) {
  /**
   * State: is the user currently dragging a file over the drop zone?
   * We use this to change the visual appearance (highlight the border)
   * to give the user feedback that they CAN drop the file here.
   */
  const [isDragging, setIsDragging] = useState(false);

  /**
   * State: is a file currently being uploaded to the server?
   * Used to show a "Uploading..." message and prevent multiple simultaneous uploads.
   */
  const [isUploading, setIsUploading] = useState(false);

  /**
   * useRef — a way to hold a reference to a DOM element.
   *
   * WHY useRef INSTEAD OF document.getElementById?
   * In React, you should avoid directly accessing the DOM. useRef gives you
   * a React-managed reference that:
   *   1. Always points to the current DOM element (even after re-renders)
   *   2. Doesn't cause re-renders when the reference changes
   *   3. Works with TypeScript (type-safe DOM access)
   *
   * We need this to programmatically click the hidden <input type="file">
   * when the user clicks on our styled drop zone.
   */
  const fileInputRef = useRef<HTMLInputElement>(null);

  /**
   * Process a file for upload — shared by both drag-and-drop and click-to-select.
   *
   * This function:
   * 1. Sets loading state to show the upload indicator
   * 2. Calls the parent's onUpload callback with the file
   * 3. Handles success or failure
   * 4. Resets the file input so the same file can be re-uploaded
   */
  async function handleFile(file: File) {
    setIsUploading(true);

    try {
      await onUpload(file); // Parent handles the actual API call
    } catch (error) {
      alert(`Upload failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      // "finally" runs whether the try succeeded or the catch ran.
      // We always want to reset the uploading state.
      setIsUploading(false);

      // Reset the file input's value so selecting the same file again triggers onChange.
      // Without this, selecting the same file twice in a row wouldn't fire onChange
      // because the browser sees the value hasn't changed.
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  /**
   * ─── DRAG AND DROP EVENT HANDLERS ──────────────────────────────────────────
   *
   * The drag-and-drop flow involves 4 events:
   *
   * 1. onDragOver: Fires REPEATEDLY while something is dragged over the element.
   *    We MUST call preventDefault() here, otherwise the browser won't allow a drop.
   *    This is an HTML5 spec requirement — it's not intuitive but it's how it works.
   *
   * 2. onDragEnter: Fires once when the dragged item enters the element's boundaries.
   *    We use this to show the visual "dragging" indicator.
   *
   * 3. onDragLeave: Fires when the dragged item leaves the element's boundaries.
   *    We use this to hide the visual indicator.
   *
   * 4. onDrop: Fires when the user releases the mouse button (drops the file).
   *    We MUST call preventDefault() here too, or the browser will navigate to the file.
   *    The dropped files are available in event.dataTransfer.files.
   */

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    // CRITICAL: Prevent default to allow dropping. Without this, the drop event
    // won't fire and the browser will try to navigate to the dropped file.
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    // Prevent the default browser behavior
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    // CRITICAL: Prevent default to stop the browser from opening the file
    event.preventDefault();
    setIsDragging(false);

    // event.dataTransfer contains the files that were dropped.
    // It's called "dataTransfer" because drag-and-drop can transfer various
    // types of data (files, text, URLs), not just files.
    const droppedFiles = event.dataTransfer.files;

    // We only handle single-file uploads in this app
    if (droppedFiles.length > 0) {
      handleFile(droppedFiles[0]);
    }
  }

  /**
   * Handle the file input's change event (when user selects a file via dialog).
   *
   * This fires when the user clicks "Open" in the file picker dialog.
   * The selected files are in event.target.files (a FileList, not a regular Array).
   */
  function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = event.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      handleFile(selectedFiles[0]);
    }
  }

  /**
   * Handle clicks on the drop zone — open the file picker dialog.
   *
   * We programmatically click the hidden <input type="file">,
   * which triggers the browser's native file selection dialog.
   * The user sees our styled drop zone but gets the native file picker.
   */
  function handleClick() {
    if (!isUploading) {
      fileInputRef.current?.click();
    }
  }

  return (
    <div className="file-upload-container">
      {/*
        THE DROP ZONE
        This div is our custom-styled upload area. It handles:
        - Drag events (for drag-and-drop)
        - Click events (to open the file picker)

        className is dynamically set based on state:
        - "dragging" class is added when a file is dragged over
        - "uploading" class is added during upload
        These classes are defined in App.css and change the appearance.
      */}
      <div
        className={`drop-zone ${isDragging ? "dragging" : ""} ${isUploading ? "uploading" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        {isUploading ? (
          // Show upload progress message
          <p>Uploading file...</p>
        ) : isDragging ? (
          // Show drop indicator when file is being dragged over
          <p>Drop your file here!</p>
        ) : (
          // Default state — show instructions
          <>
            <p className="drop-zone-title">Drag & drop a file here, or click to select</p>
            <p className="drop-zone-subtitle">Maximum file size: 50 MB</p>
          </>
        )}
      </div>

      {/*
        HIDDEN FILE INPUT
        This input is invisible (display: none in CSS), but still functional.
        When we call fileInputRef.current.click(), it opens the file dialog.
        When the user selects a file, onChange fires.

        ref={fileInputRef} connects this DOM element to our useRef variable,
        so we can access it programmatically.
      */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        className="file-input-hidden"
      />
    </div>
  );
}
