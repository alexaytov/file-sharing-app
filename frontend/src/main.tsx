/**
 * ============================================================================
 * APPLICATION ENTRY POINT — Where React takes over the browser
 * ============================================================================
 *
 * This is the first JavaScript code that runs when the page loads.
 * Its only job is to:
 *   1. Find the <div id="root"> element in index.html
 *   2. Create a React "root" (the connection between React and the DOM)
 *   3. Render the App component into that div
 *
 * After this, React is in charge of everything inside <div id="root">.
 * All UI updates happen through React's virtual DOM reconciliation.
 *
 * VIRTUAL DOM:
 * React doesn't modify the real DOM directly. Instead, it maintains a lightweight
 * copy (the "virtual DOM"). When state changes, React:
 *   1. Creates a new virtual DOM tree
 *   2. Compares it with the previous one (this is called "diffing")
 *   3. Only updates the parts of the real DOM that actually changed
 * This is much faster than re-rendering the entire page.
 * ============================================================================
 */

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";

/**
 * Find the DOM element where React will render.
 * This must match the id of the div in index.html.
 *
 * The `!` at the end is TypeScript's "non-null assertion operator."
 * getElementById can return null (if the element doesn't exist),
 * but we KNOW it exists because we put it in index.html.
 * The `!` tells TypeScript: "Trust me, this won't be null."
 *
 * ALTERNATIVE (more cautious approach):
 *   const rootElement = document.getElementById('root');
 *   if (!rootElement) throw new Error('Root element not found');
 *   ReactDOM.createRoot(rootElement).render(...)
 */
const rootElement = document.getElementById("root")!;

/**
 * createRoot is React 18+'s way to initialize a React application.
 * (Older versions used ReactDOM.render() which is now deprecated.)
 *
 * createRoot enables "concurrent features" — React's ability to work on
 * multiple tasks simultaneously and interrupt rendering to handle urgent
 * updates (like user input) first.
 */
const root = ReactDOM.createRoot(rootElement);

/**
 * Render the application.
 *
 * React.StrictMode is a development-only wrapper that:
 *   1. Double-invokes component functions to detect side effects
 *   2. Warns about deprecated API usage
 *   3. Warns about potential issues with concurrent features
 *
 * StrictMode has NO effect in production builds — it's stripped out.
 * The "double-invoking" can be confusing (you might see console.log twice),
 * but it helps catch bugs where components depend on being called exactly once.
 */
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
