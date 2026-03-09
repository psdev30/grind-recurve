/**
 * NotFound.tsx
 *
 * Catch-all 404 page rendered by the "*" route in App.tsx for any URL that
 * doesn't match a defined route. Logs the attempted path to the console so
 * it shows up in error monitoring without surfacing anything to the user.
 *
 * Provides a single "Return to Home" anchor so the user can recover without
 * using the browser's back button.
 */

import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  // useLocation gives us the current URL pathname so we can log it precisely.
  const location = useLocation();

  /**
   * Log the bad route on mount. The effect dependency is location.pathname so
   * it re-fires if the user somehow navigates to a different 404 path while
   * this component is mounted (edge case, but correct behaviour).
   */
  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold">404</h1>
        <p className="mb-4 text-xl text-muted-foreground">Oops! Page not found</p>
        {/* Plain <a> rather than React Router <Link> so it works even if the
            router context were somehow unavailable. "/" always resolves to the
            app root which is protected and redirects to /auth if unauthenticated. */}
        <a href="/" className="text-primary underline hover:text-primary/90">
          Return to Home
        </a>
      </div>
    </div>
  );
};

export default NotFound;
