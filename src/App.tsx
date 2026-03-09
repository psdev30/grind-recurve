/**
 * App.tsx
 *
 * The root component of the application. It is responsible for:
 *
 *   1. Wiring up all global providers that every page needs access to.
 *   2. Declaring the client-side route table.
 *   3. Enforcing authentication via ProtectedRoute.
 *
 * Provider stack (outer → inner):
 *
 *   QueryClientProvider  — makes @tanstack/react-query's cache available globally.
 *                          The app currently uses it for background data-fetching
 *                          patterns; a single QueryClient instance is shared.
 *
 *   AuthProvider         — exposes the Supabase session and auth helpers (signIn,
 *                          signOut, signInWithGitHub, etc.) via the useAuth hook.
 *                          Must be inside QueryClientProvider but outside everything
 *                          that calls useAuth.
 *
 *   TooltipProvider      — required by Radix UI Tooltip components. Wraps the entire
 *                          tree so tooltips work anywhere without a local provider.
 *
 *   Toaster / Sonner     — Radix UI toast notifications (Toaster) and the Sonner
 *                          toast library (used for most in-app feedback messages).
 *                          Both are mounted at the root so their portals render
 *                          above all other content in the DOM stacking context.
 *
 *   BrowserRouter        — enables client-side routing via the HTML5 History API.
 *                          Must be inside all the providers above since route changes
 *                          may trigger re-renders that depend on those contexts.
 *
 * Routes:
 *   "/"     → Index page (the main app), protected — redirects to /auth if signed out.
 *   "/auth" → Auth page (sign-in / sign-up / GitHub OAuth).
 *   "*"     → NotFound (404 catch-all).
 */

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { useAuth } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

/**
 * A single QueryClient instance shared across the entire app.
 * Creating it outside the component prevents it from being recreated on
 * every render of App (which would reset the query cache unnecessarily).
 */
const queryClient = new QueryClient();

/**
 * ProtectedRoute
 *
 * A lightweight wrapper that enforces authentication before rendering its
 * children. Used to guard the "/" route so unauthenticated users are
 * redirected to "/auth".
 *
 * Three states:
 *   - loading === true  : Show a spinner while Supabase resolves the session.
 *                         This prevents a flash of the login page for users who
 *                         are already authenticated.
 *   - user === null     : Not authenticated → redirect to /auth.
 *                         `replace` removes the attempted route from the browser
 *                         history so pressing Back doesn't loop back to the 404.
 *   - user !== null     : Authenticated → render the children as-is.
 */
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  // Show a centred spinner while the auth state is being determined.
  // Without this guard, `user` would briefly be null on every page load
  // before Supabase resolves the persisted session, causing a redirect flash.
  if (loading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );

  // Not signed in — redirect to the auth page
  if (!user) return <Navigate to="/auth" replace />;

  // Signed in — render the page
  return <>{children}</>;
};

/**
 * App
 *
 * The application root. Rendered by main.tsx inside React.StrictMode.
 * All providers are composed here; no provider logic lives inside individual pages.
 */
const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        {/* Toast portals — rendered at the very top of the stacking context */}
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Main app — requires authentication */}
            <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
            {/* Auth page — publicly accessible (redirects to "/" if already signed in) */}
            <Route path="/auth" element={<Auth />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            {/* 404 catch-all — must be last so it only matches unrecognised paths */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
