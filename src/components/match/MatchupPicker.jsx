import React from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

const MATCHUP_TEMPLATES = [
  { teamA: 'Ballygunner', teamB: 'DLS', colorA: '#EF4444', colorB: '#3B82F6' },
  { teamA: 'Ballygunner', teamB: 'ms', colorA: '#EF4444', colorB: '#D97706' },
  { teamA: 'Ballygunner', teamB: 'Passage', colorA: '#EF4444', colorB: '#EF4444' },
];

export default function MatchupPicker({ onSelect }) {
  return (
    <div className="space-y-2 select-none-tapping">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
        Recent Matchups
      </Label>
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {MATCHUP_TEMPLATES.map((t, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onSelect(t)}
            className="flex items-center gap-2 whitespace-nowrap px-3.5 py-1.5 rounded-full border border-border/50 bg-card hover:bg-muted/10 hover:border-primary/30 transition-all text-xs font-semibold shadow-sm active:scale-95 text-foreground"
          >
            <span 
              className="w-2 h-2 rounded-full" 
              style={{ backgroundColor: t.colorA }} 
            />
            <span>{t.teamA}</span>
            <span className="text-muted-foreground/50 text-[10px]">vs</span>
            <span 
              className="w-2 h-2 rounded-full" 
              style={{ backgroundColor: t.colorB }} 
            />
            <span>{t.teamB}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
