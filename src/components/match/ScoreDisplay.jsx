import React from 'react';

export default function ScoreDisplay({ goals = 0, points = 0, color = '#3B82F6' }) {
  const total = goals * 3 + points;
  return (
    <div className="text-center p-3 rounded-2xl bg-muted/20 border border-border/30">
      <p className="font-display font-extrabold text-5xl leading-tight" style={{ color }}>
        {goals}-{String(points).padStart(2, '0')}
      </p>
      <p className="text-xs font-semibold text-muted-foreground mt-1">
        {total} total points
      </p>
    </div>
  );
}
