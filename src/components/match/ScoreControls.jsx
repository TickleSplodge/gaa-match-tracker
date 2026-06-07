import React from 'react';
import { Plus, Minus } from 'lucide-react';

export default function ScoreControls({ goals = 0, points = 0, onGoalsChange, onPointsChange, color = '#3B82F6' }) {
  
  const handleGoalsInc = () => onGoalsChange(goals + 1);
  const handleGoalsDec = () => onGoalsChange(Math.max(0, goals - 1));
  const handlePointsInc = () => onPointsChange(points + 1);
  const handlePointsDec = () => onPointsChange(Math.max(0, points - 1));

  return (
    <div className="flex justify-around items-center gap-4 select-none-tapping">
      {/* Goals Control */}
      <div className="flex flex-col items-center gap-1.5">
        <span className="text-[10px] uppercase font-bold text-muted-foreground">Goals</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGoalsDec}
            className="w-10 h-10 rounded-xl bg-muted/40 border border-border/30 hover:bg-muted/60 flex items-center justify-center font-bold text-foreground transition-colors select-none"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="font-display font-extrabold text-lg w-6 text-center select-none">{goals}</span>
          <button
            type="button"
            onClick={handleGoalsInc}
            className="w-12 h-12 rounded-xl text-white flex items-center justify-center font-bold shadow-md transition-all active:scale-95 select-none"
            style={{ backgroundColor: color }}
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Points Control */}
      <div className="flex flex-col items-center gap-1.5">
        <span className="text-[10px] uppercase font-bold text-muted-foreground">Points</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePointsDec}
            className="w-10 h-10 rounded-xl bg-muted/40 border border-border/30 hover:bg-muted/60 flex items-center justify-center font-bold text-foreground transition-colors select-none"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="font-display font-extrabold text-lg w-6 text-center select-none">{points}</span>
          <button
            type="button"
            onClick={handlePointsInc}
            className="w-12 h-12 rounded-xl text-white flex items-center justify-center font-bold shadow-md transition-all active:scale-95 select-none"
            style={{ backgroundColor: color }}
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
