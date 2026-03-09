/**
 * Header.tsx
 *
 * The top-level navigation bar that is sticky-positioned across all views of the app.
 * It serves four purposes:
 *
 *   1. Branding — displays the "CodeFlow" logo and subtitle.
 *   2. Data management — hosts the DataBackup component (export / import JSON backup).
 *   3. Authentication — shows the signed-in username and a Sign Out button when the
 *      user is authenticated; shows a Sign In button otherwise.
 *   4. Destructive reset — provides a globally accessible "Reset" action that clears
 *      all review history after a confirmation dialog, preventing accidental data loss.
 *
 * The header is `sticky top-0 z-50` so it remains visible as the user scrolls through
 * long problem lists. `backdrop-blur-sm` gives a frosted-glass effect over list content
 * that scrolls beneath it.
 */

import { Code2, RotateCcw, LogIn, LogOut, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from './ThemeToggle';
import { DataBackup } from './DataBackup';
import { ReviewData } from '@/lib/spacedRepetition';
import { useAuth } from '@/contexts/AuthContext';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

/**
 * Props for Header.
 *
 * @prop onReset        - Callback invoked when the user confirms the "Reset Everything"
 *                        action. The parent (Index.tsx) is responsible for clearing all
 *                        review data from the store and Supabase.
 * @prop reviewDataMap  - The complete map of problem id → ReviewData that is passed down
 *                        to DataBackup so it can serialise the user's progress into a
 *                        downloadable JSON file.
 * @prop onImport       - Callback invoked by DataBackup after the user selects a valid
 *                        backup JSON file. Receives the parsed reviewDataMap so the parent
 *                        can hydrate the store with the imported data.
 */
interface HeaderProps {
  onReset: () => void;
  reviewDataMap: Record<number, ReviewData>;
  onImport: (data: Record<number, ReviewData>) => void;
}

/**
 * Header
 *
 * Renders the application's sticky top bar. It is self-contained: all auth state
 * comes from the useAuth context and navigation is handled by react-router's
 * useNavigate hook, so the parent does not need to pass any routing concerns.
 */
export const Header = ({ onReset, reviewDataMap, onImport }: HeaderProps) => {
  // useAuth exposes the Supabase session user object (null when signed out)
  // and a signOut helper that invalidates the session and updates the context.
  const { user, signOut } = useAuth();

  // Used to navigate programmatically to the /auth route for unauthenticated users
  const navigate = useNavigate();

  return (
    // sticky + z-50 keeps the bar above all scrollable content and modals
    // backdrop-blur-sm creates a translucent blur effect over scrolled content
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">

          {/* ---------------------------------------------------------------- */}
          {/* Left side: branding                                               */}
          {/* ---------------------------------------------------------------- */}
          <div className="flex items-center gap-3">
            {/* Icon container with a subtle primary-tinted background */}
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Code2 className="w-6 h-6" />
            </div>
            <div>
              {/* App name — "Flow" is coloured with the primary accent to break up the wordmark */}
              <h1 className="text-xl font-mono font-bold tracking-tight">
                Code<span className="text-primary">Flow</span>
              </h1>
              <p className="text-xs text-muted-foreground">
                NeetCode 150 with spaced repetition
              </p>
            </div>
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* Right side: controls                                              */}
          {/* ---------------------------------------------------------------- */}
          <div className="flex items-center gap-2">
            {/* Export / Import JSON backup — passes full review data down */}
            <DataBackup reviewDataMap={reviewDataMap} onImport={onImport} />

            {/* Theme switcher — cycles between light, dark, and midnight modes */}
            <ThemeToggle />

            {/* Auth section — conditionally renders based on session state */}
            {user ? (
              <>
                {/* Show the part of the email before the "@" as a compact username chip */}
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <User className="w-3 h-3" />
                  {user.email?.split('@')[0]}
                </span>
                {/* Sign Out calls the Supabase signOut from the AuthContext */}
                <Button variant="ghost" size="sm" onClick={signOut}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
              </>
            ) : (
              // Unauthenticated — show a Sign In button that navigates to /auth
              <Button variant="ghost" size="sm" onClick={() => navigate('/auth')}>
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </Button>
            )}

            {/* Reset — wrapped in an AlertDialog to require explicit confirmation.
                The action is intentionally styled with destructive colours to signal
                irreversibility. The parent's onReset callback handles the actual
                data deletion from the store and database. */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="text-muted-foreground">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset all progress?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete all your review history, notes, and scores. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onReset} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Reset Everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </header>
  );
};
