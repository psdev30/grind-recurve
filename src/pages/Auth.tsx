/**
 * Auth.tsx
 *
 * The authentication gate for the entire application. This page handles three
 * distinct flows, all within the same card UI:
 *
 *   1. Email / password sign-in  — existing users log back in.
 *   2. Email / password sign-up  — new users create an account.
 *   3. GitHub OAuth              — one-click auth via GitHub (no password needed).
 *
 * The page is deliberately simple: a single card that toggles between "Sign In"
 * and "Sign Up" modes via a ghost button at the bottom. GitHub OAuth always
 * triggers a redirect regardless of which mode is active.
 *
 * Route guard:
 *   If the user is already authenticated (user !== null in AuthContext) this page
 *   immediately redirects to "/" via the useEffect below, so authenticated users
 *   never see the login form.
 *
 * Error handling:
 *   Supabase error messages are user-friendly enough to surface directly, with the
 *   exception of "Invalid login credentials" which is reworded to avoid revealing
 *   whether the email or the password is wrong.
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Code2, LogIn, UserPlus, Github } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const Auth = () => {
  // true = sign-in mode, false = sign-up mode. Toggled by the ghost button.
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Disables all interactive elements while an async auth call is in flight.
  const [loading, setLoading] = useState(false);

  const { signIn, signUp, signInWithGitHub, user } = useAuth();
  const navigate = useNavigate();

  /**
   * Redirect guard — if the user is already authenticated (e.g. they navigated
   * back to /auth manually, or the OAuth callback resolved the session) we send
   * them immediately to the main app. The dependency on `navigate` satisfies the
   * exhaustive-deps rule without causing infinite loops since navigate is stable.
   */
  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  /**
   * Handles both sign-in and sign-up form submissions.
   *
   * Front-end validation runs first (empty fields, minimum password length) to
   * give instant feedback without a network round-trip. After that, the relevant
   * Supabase auth method is called. Common Supabase error strings are mapped to
   * cleaner user-facing messages.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    // Prevent the browser from doing a full page reload on form submit
    e.preventDefault();

    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    // Supabase itself enforces ≥6 characters, but catching it here avoids the
    // round-trip and gives a clearer message than the generic Supabase error.
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) {
          // "Invalid login credentials" is the Supabase string for wrong email OR password.
          // We deliberately don't distinguish between the two to avoid email enumeration.
          if (error.message.includes('Invalid login credentials')) {
            toast.error('Invalid email or password');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('Welcome back!');
          // AuthContext will update `user`, triggering the useEffect redirect above,
          // but we also navigate explicitly here for immediacy.
          navigate('/');
        }
      } else {
        const { error } = await signUp(email, password);
        if (error) {
          // "User already registered" means the email is taken — suggest logging in instead.
          if (error.message.includes('User already registered')) {
            toast.error('This email is already registered. Try logging in.');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('Account created! You can now sign in.');
          navigate('/');
        }
      }
    } catch (err) {
      // Unexpected non-Supabase errors (e.g. network failure)
      toast.error('An unexpected error occurred');
    } finally {
      // Always re-enable the form regardless of success or failure
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* App logo / branding — centred above the card */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <Code2 className="w-8 h-8 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">NeetCode 150 Tracker</h1>
        </div>

        {/* Frosted glass card — subtle bg-card/50 + backdrop-blur for depth */}
        <Card className="border-border/50 bg-card/50 backdrop-blur">
          <CardHeader className="space-y-1">
            {/* Title and subtitle update reactively when the mode toggle fires */}
            <CardTitle className="text-2xl text-center">
              {isLogin ? 'Welcome back' : 'Create an account'}
            </CardTitle>
            <CardDescription className="text-center">
              {isLogin
                ? 'Sign in to sync your progress across devices'
                : 'Sign up to save your progress to the cloud'}
            </CardDescription>
          </CardHeader>

          {/* The entire card body is wrapped in a <form> so pressing Enter in any
              input field triggers handleSubmit naturally. */}
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {/* GitHub OAuth button — placed at the top as it's the lower-friction option.
                  GitHub's OAuth flow opens a popup / redirect; Supabase handles the callback
                  and fires an onAuthStateChange event that resolves the session. */}
              <Button
                type="button" // Must be "button" — otherwise pressing Enter in the form submits via GitHub
                variant="outline"
                className="w-full"
                onClick={async () => {
                  setLoading(true);
                  const { error } = await signInWithGitHub();
                  if (error) {
                    toast.error(error.message);
                  }
                  // Note: loading is NOT reset to false on success because the page will
                  // redirect as part of the OAuth callback flow.
                  setLoading(false);
                }}
                disabled={loading}
              >
                <Github className="w-4 h-4 mr-2" />
                Continue with GitHub
              </Button>

              {/* Visual divider between OAuth and email/password sections */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or continue with email</span>
                </div>
              </div>

              {/* Email field */}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-secondary border-0"
                  disabled={loading}
                />
              </div>

              {/* Password field — type="password" masks input automatically */}
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-secondary border-0"
                  disabled={loading}
                />
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-4">
              {/* Primary submit button — label and icon swap based on current mode */}
              <Button
                type="submit"
                className="w-full"
                disabled={loading}
              >
                {loading ? (
                  'Loading...'
                ) : isLogin ? (
                  <>
                    <LogIn className="w-4 h-4 mr-2" />
                    Sign In
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Sign Up
                  </>
                )}
              </Button>

              {/* Mode toggle — flips between sign-in and sign-up without navigation */}
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => setIsLogin(!isLogin)}
                disabled={loading}
              >
                {isLogin
                  ? "Don't have an account? Sign up"
                  : 'Already have an account? Sign in'}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default Auth;
