/**
 * main.tsx
 *
 * The application entry point. This is the first JavaScript file executed by
 * the browser after Vite bundles and serves the app.
 *
 * Responsibilities:
 *   1. Register a global error listener that handles stale JS chunk 404s caused
 *      by Vercel deployments (see below).
 *   2. Mount the React application into the "#root" div in index.html.
 *   3. Wrap the app in React.StrictMode to surface potential issues during
 *      development (double-invocation of effects, deprecated API warnings, etc.).
 *
 * ── Stale chunk handler ──────────────────────────────────────────────────────
 * When Vercel (or any CDN) deploys a new build, it invalidates the old hashed
 * JS/CSS chunk URLs. If a user has the old version open in their browser and
 * then tries to lazily load a new route chunk, the request returns a 404.
 * This manifests as one of the error messages listed in the listener below.
 *
 * The fix: on the first such error, write a flag to sessionStorage and reload
 * the page. The reload fetches the latest index.html which references the new
 * chunk URLs. The sessionStorage flag prevents an infinite reload loop in case
 * the new chunks are also broken for some reason.
 */

import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

/**
 * Global error listener for stale deployment chunk failures.
 *
 * Triggered by `window.addEventListener('error', ...)` which fires for
 * uncaught JavaScript errors, including module load failures that bubble up
 * as ErrorEvent objects with a descriptive message string.
 *
 * The three message strings cover:
 *   - Chrome / Edge: "Failed to fetch dynamically imported module"
 *   - Firefox / Safari: "Importing a module script failed"
 *   - CSS preload failures: "Unable to preload CSS"
 */
window.addEventListener('error', (event) => {
  const msg = event.message ?? '';
  if (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Unable to preload CSS')
  ) {
    // Only attempt the reload once per browser session to avoid infinite loops
    const reloadedKey = 'chunk-reload-attempted';
    if (!sessionStorage.getItem(reloadedKey)) {
      sessionStorage.setItem(reloadedKey, '1');
      window.location.reload();
    }
  }
});

/**
 * Mount the React tree into the single "#root" div defined in index.html.
 * The non-null assertion (!) is safe because the div is hardcoded in the HTML
 * template and will always be present when this script runs.
 */
createRoot(document.getElementById("root")!).render(
  // StrictMode is development-only; it has no effect in production builds.
  // It intentionally double-invokes render functions and effects to help surface
  // side-effects that depend on lifecycle timing assumptions.
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
