/**
 * AuthContext.tsx
 *
 * React context that provides authentication state and actions to the entire
 * application. Any component that needs to know who is logged in, or that
 * needs to trigger a login/logout, consumes this context via the `useAuth`
 * hook.
 *
 * Authentication is handled entirely by Supabase Auth, which supports:
 *   - Email + password sign-in and sign-up
 *   - GitHub OAuth (redirects to GitHub, then back to the app)
 *
 * Session lifecycle:
 *   Supabase stores the session JWT in `localStorage` (configured in client.ts).
 *   On app load the context:
 *     1. Sets up an `onAuthStateChange` listener so all future token refreshes
 *        and sign-in/out events are reflected immediately.
 *     2. Calls `getSession()` to hydrate state from any existing localStorage
 *        session so the user doesn't have to re-authenticate on every page load.
 *
 * The listener is set up BEFORE `getSession()` to avoid a race condition where
 * a token refresh fires between when we read the session and when the listener
 * is attached, which would leave state stale.
 *
 * Usage:
 *   Wrap the app root with <AuthProvider> (done in main.tsx or App.tsx), then
 *   in any component:
 *     const { user, signIn, signOut } = useAuth();
 */

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

// ---------------------------------------------------------------------------
// Context type
// ---------------------------------------------------------------------------

/**
 * Shape of the value provided by AuthContext.Provider.
 *
 * All sign-in/sign-up methods return `{ error }` rather than throwing so
 * callers can handle errors inline without try/catch boilerplate.
 */
interface AuthContextType {
  /** The currently authenticated Supabase User object, or null if logged out. */
  user: User | null;
  /**
   * The current Supabase Session, which includes the JWT access token and
   * refresh token. Null if not authenticated. Most components only need `user`,
   * but `session` is exposed for cases where the raw token is required (e.g.,
   * making authenticated third-party API calls).
   */
  session: Session | null;
  /**
   * True while the initial session check is in flight on app load. Consumers
   * should render a loading spinner or nothing until this is false to avoid
   * flickering between "logged in" and "logged out" states.
   */
  loading: boolean;
  /**
   * Sign in with email and password.
   * @returns `{ error: null }` on success, `{ error: Error }` on failure.
   */
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  /**
   * Register a new user with email and password.
   * Supabase sends a confirmation email; the user is not fully authenticated
   * until they click the link (which redirects to `window.location.origin/`).
   * @returns `{ error: null }` on success, `{ error: Error }` on failure.
   */
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>;
  /**
   * Initiate GitHub OAuth flow. Redirects the browser to GitHub; on success
   * GitHub redirects back to `window.location.origin/` with an auth code that
   * Supabase exchanges for a session automatically.
   * @returns `{ error: null }` on redirect, `{ error: Error }` if the redirect fails.
   */
  signInWithGitHub: () => Promise<{ error: Error | null }>;
  /** Sign out the current user and clear the local session. */
  signOut: () => Promise<void>;
}

// ---------------------------------------------------------------------------
// Context creation
// ---------------------------------------------------------------------------

/**
 * The context object. Initialised as `undefined` so `useAuth` can detect when
 * it is called outside of an `<AuthProvider>` and throw a helpful error.
 */
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ---------------------------------------------------------------------------
// Provider component
// ---------------------------------------------------------------------------

/**
 * Wrap the application (or a subtree) with this provider to make auth state
 * available to all descendant components via `useAuth`.
 *
 * Typically placed at the root in main.tsx or App.tsx:
 *   <AuthProvider>
 *     <App />
 *   </AuthProvider>
 *
 * @param children React children that will have access to the auth context.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // `user` holds the Supabase User object (email, id, metadata, etc.)
  const [user, setUser] = useState<User | null>(null);

  // `session` holds the full session including JWT tokens. Kept in state so
  // components that need the raw token can read it without calling the async
  // `getSession()` API.
  const [session, setSession] = useState<Session | null>(null);

  // `loading` is true until we've confirmed whether a session exists. During
  // this window the app should show a loading state rather than the auth forms
  // or authenticated UI (which would cause a visible flicker).
  const [loading, setLoading] = useState(true);

  // ---------------------------------------------------------------------------
  // Session initialisation
  // ---------------------------------------------------------------------------
  useEffect(() => {
    /**
     * Step 1: Register the auth state change listener FIRST.
     *
     * `onAuthStateChange` fires on every auth event:
     *   SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED, USER_UPDATED, etc.
     *
     * By registering before calling `getSession()` we ensure that if a token
     * refresh happens during the initial load it is not missed. The listener
     * also sets `loading: false` so the app unblocks as soon as auth state
     * is known.
     *
     * The `session` argument can be null (SIGNED_OUT event) or a valid Session
     * object (all other events). `session?.user ?? null` extracts the user
     * safely from a nullable session.
     */
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    /**
     * Step 2: Read any existing session from localStorage.
     *
     * `getSession()` returns the current session synchronously from the
     * in-memory cache (hydrated from localStorage) without a network call.
     * This is the "are we already logged in?" check on page load.
     *
     * Note: This ALSO triggers the `onAuthStateChange` listener above (with
     * event INITIAL_SESSION), so both callbacks update state. The redundancy
     * is harmless — the last write wins and the values will be identical.
     */
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    /**
     * Cleanup: unsubscribe the listener when the AuthProvider unmounts.
     * Without this, the stale listener would continue firing after the
     * component is gone, causing setState calls on an unmounted component.
     */
    return () => subscription.unsubscribe();
  }, []); // Empty dependency array — run once on mount only

  // ---------------------------------------------------------------------------
  // Auth actions
  // ---------------------------------------------------------------------------

  /**
   * Sign in with email and password using Supabase Auth.
   *
   * On success, `onAuthStateChange` fires with SIGNED_IN and updates the user/
   * session state automatically — no manual state update needed here.
   *
   * @param email    User's email address.
   * @param password User's password.
   * @returns `{ error }` where error is null on success or an Error on failure
   *          (e.g., wrong password, unconfirmed email).
   */
  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  /**
   * Register a new account with email and password.
   *
   * Supabase sends a confirmation email to the address. The `emailRedirectTo`
   * option tells Supabase where to send the user after they click the
   * confirmation link — in this case, the app root.
   *
   * The user is NOT fully authenticated until they confirm their email. Calling
   * `signUp` for an already-registered email returns a success (Supabase does
   * not reveal whether an email is registered) but sends another confirmation.
   *
   * @param email    New user's email address.
   * @param password Chosen password.
   * @returns `{ error }` where error is null on success.
   */
  const signUp = async (email: string, password: string) => {
    // `window.location.origin` is used instead of a hardcoded URL so the app
    // works in both development (http://localhost:5173) and production.
    const redirectUrl = `${window.location.origin}/`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });
    return { error };
  };

  /**
   * Initiate the GitHub OAuth login flow.
   *
   * This redirects the browser away from the app to GitHub's OAuth page.
   * After the user grants permission, GitHub redirects back to `redirectTo`
   * with an auth code, and Supabase automatically exchanges it for a session.
   * The `onAuthStateChange` listener then fires with SIGNED_IN.
   *
   * The cast `error as Error | null` is needed because Supabase types the
   * OAuth error as `AuthError | null` whereas our interface expects `Error | null`.
   * `AuthError` extends `Error` so the cast is safe.
   *
   * @returns `{ error }` — on a successful redirect this resolves almost
   *          immediately with `{ error: null }` (the actual auth result is
   *          handled after the redirect).
   */
  const signInWithGitHub = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });
    return { error: error as Error | null };
  };

  /**
   * Sign out the current user.
   *
   * Clears the session from localStorage and fires the `onAuthStateChange`
   * listener with SIGNED_OUT, which sets `user` and `session` to null
   * automatically.
   */
  const signOut = async () => {
    await supabase.auth.signOut();
  };

  // ---------------------------------------------------------------------------
  // Provider render
  // ---------------------------------------------------------------------------

  /**
   * Provide all auth state and actions to the component tree.
   * Children should not be conditionally hidden here — that is the
   * responsibility of route-level guards that consume `useAuth`.
   */
  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signInWithGitHub, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Consumer hook
// ---------------------------------------------------------------------------

/**
 * Access authentication state and actions from any component inside
 * `<AuthProvider>`.
 *
 * @throws {Error} If called outside of an `<AuthProvider>` — catches the
 *                 common mistake of forgetting to wrap the app.
 *
 * @returns The AuthContextType object with user, session, loading, and actions.
 *
 * @example
 *   const { user, signOut } = useAuth();
 *   if (!user) return <LoginPage />;
 */
export function useAuth() {
  const context = useContext(AuthContext);
  // Guard: context is `undefined` only when useAuth is called outside the provider.
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
