import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../App';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { forgotPassword } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await forgotPassword(email);
      setMessage('A password reset email has been sent. Please check your inbox.');
    } catch (err) {
      setError(err.message || 'Failed to send reset email');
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
          <p className="text-xs text-muted-foreground mt-1">Reset your sideline account password</p>
        </div>

        {/* ForgotPassword Card */}
        <Card className="p-6 shadow-xl border border-border/50 bg-card text-card-foreground">
          {error && (
            <div className="p-3 mb-4 rounded-xl bg-red-100 text-red-600 text-xs font-semibold text-center">
              {error}
            </div>
          )}
          {message && (
            <div className="p-3 mb-4 rounded-xl bg-emerald-100 text-emerald-700 text-xs font-semibold text-center">
              {message}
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

            <Button type="submit" disabled={loading} className="w-full font-bold">
              {loading ? 'Sending...' : 'Send Reset Link'}
            </Button>

          </form>

          {/* Login Prompt */}
          <p className="text-center text-xs text-muted-foreground mt-5">
            Back to{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">
              Sign In
            </Link>
          </p>

        </Card>
      </div>
    </div>
  );
}
