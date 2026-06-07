import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../App';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [defaultTeam, setDefaultTeam] = useState('Ballygunner');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(email, password, defaultTeam);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to register');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setLoading(true);
    try {
      console.log("Google Sign-Up clicked. loginWithGoogle:", loginWithGoogle);
      if (!loginWithGoogle) {
        throw new Error("Google login function is not available in AuthContext.");
      }
      await loginWithGoogle();
      console.log("Google Sign-Up succeeded.");
      alert("Sign-Up with Google succeeded! Redirecting to Dashboard...");
      navigate('/');
    } catch (err) {
      console.error("Google Sign-Up failed:", err);
      setError(err.message || 'Failed to register with Google');
      alert("Google Sign-Up failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 select-none-tapping">
      <div className="w-full max-w-sm">
        
        {/* Title */}
        <div className="text-center mb-6">
          <h1 className="font-display font-extrabold text-3xl tracking-tight text-foreground">
            GAA Match <span className="text-primary">Tracker</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-1">Create an account to manage your team stats</p>
        </div>

        {/* Register Card */}
        <Card className="p-6 shadow-xl border border-border/50 bg-card text-card-foreground">
          {error && (
            <div className="p-3 mb-4 rounded-xl bg-red-100 text-red-600 text-xs font-semibold text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="space-y-1">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                required
                placeholder="coach@ballygunner.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="bg-card text-card-foreground"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                placeholder="Min 6 characters"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="bg-card text-card-foreground"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="defaultTeam">Default Team Name</Label>
              <Input
                id="defaultTeam"
                type="text"
                placeholder="Ballygunner"
                value={defaultTeam}
                onChange={e => setDefaultTeam(e.target.value)}
                className="bg-card text-card-foreground"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full font-bold">
              {loading ? 'Creating Account...' : 'Create Account'}
            </Button>

          </form>

          {/* Divider separator */}
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/80" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase">
              <span className="bg-card px-2 text-muted-foreground font-semibold">Or continue with</span>
            </div>
          </div>

          {/* Google Sign Up Button */}
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleGoogleSignUp} 
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 border-border bg-card text-foreground hover:bg-muted/30 font-bold h-10 rounded-xl transition-all"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.68 1.54 14.98 1 12 1 7.35 1 3.37 3.67 1.39 7.56l3.89 3.02C6.2 7.7 8.89 5.04 12 5.04z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.44h6.44c-.28 1.44-1.09 2.66-2.31 3.48l3.6 2.79c2.1-1.94 3.31-4.79 3.31-8.37z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.54c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29L1.39 6.94C.5 8.71 0 10.7 0 12.8s.5 4.09 1.39 5.86l3.89-3.12z"
              />
              <path
                fill="#34A853"
                d="M12 23c3.24 0 5.97-1.08 7.96-2.92l-3.6-2.79c-1.02.68-2.33 1.09-3.9 1.09-3.11 0-5.8-2.66-6.73-5.54L1.84 15.9A11.95 11.95 0 0012 23z"
              />
            </svg>
            Google
          </Button>

          {/* Login Prompt */}
          <p className="text-center text-xs text-muted-foreground mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">
              Sign In here
            </Link>
          </p>

        </Card>
      </div>
    </div>
  );
}
