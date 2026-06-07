import React from 'react';
import ScoreDisplay from './ScoreDisplay';
import ScoreControls from './ScoreControls';

export default function LiveScorePanel({
  teamAName, teamBName,
  teamAGoals, teamAPoints,
  teamBGoals, teamBPoints,
  teamAColor, teamBColor,
  onTeamAGoalsChange, onTeamAPointsChange,
  onTeamBGoalsChange, onTeamBPointsChange
}) {
  return (
    <div className="space-y-6 select-none-tapping">
      {/* Team A controls */}
      <div className="space-y-3">
        <h3 className="text-center font-display font-extrabold text-sm truncate" style={{ color: teamAColor }}>
          {teamAName || 'Home Team'}
        </h3>
        <ScoreDisplay goals={teamAGoals} points={teamAPoints} color={teamAColor} />
        <ScoreControls 
          goals={teamAGoals} points={teamAPoints} 
          onGoalsChange={onTeamAGoalsChange} onPointsChange={onTeamAPointsChange} 
          color={teamAColor} 
        />
      </div>
      
      <div className="flex items-center gap-2">
        <div className="flex-1 h-px bg-border/40" />
        <span className="font-display font-bold text-muted-foreground/30 text-xs">VS</span>
        <div className="flex-1 h-px bg-border/40" />
      </div>

      {/* Team B controls */}
      <div className="space-y-3">
        <h3 className="text-center font-display font-extrabold text-sm truncate" style={{ color: teamBColor }}>
          {teamBName || 'Away Team'}
        </h3>
        <ScoreDisplay goals={teamBGoals} points={teamBPoints} color={teamBColor} />
        <ScoreControls 
          goals={teamBGoals} points={teamBPoints} 
          onGoalsChange={onTeamBGoalsChange} onPointsChange={onTeamBPointsChange} 
          color={teamBColor} 
        />
      </div>
    </div>
  );
}
