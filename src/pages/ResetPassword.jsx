import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';

export default function ResetPassword() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 select-none-tapping">
      <div className="w-full max-w-sm text-center">
        <Card className="p-6 border border-border/50 bg-card text-card-foreground shadow-xl">
          <h2 className="font-display font-bold text-lg text-foreground">Password Reset Completed</h2>
          <p className="text-xs text-muted-foreground mt-2">
            If you have successfully completed your password reset using the emailed link, you can now proceed to log in.
          </p>
          <Link to="/login" className="inline-block mt-4 text-xs text-primary font-semibold hover:underline">
            Back to Sign In
          </Link>
        </Card>
      </div>
    </div>
  );
}
