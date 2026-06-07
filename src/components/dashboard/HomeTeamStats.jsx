import React, { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Trophy, TrendingUp, Edit2, Check, Target, TrendingDown } from 'lucide-react';
import { base44 } from '@/api/baseClient';

export default function HomeTeamStats({ matches = [], defaultTeam = 'Ballygunner', onDefaultTeamChange }) {
  const [editing, setEditing] = useState(false);
  const [teamInput, setTeamInput] = useState(defaultTeam);

  // Sync input value if defaultTeam changes
  React.useEffect(() => {
    setTeamInput(defaultTeam);
  }, [defaultTeam]);

  const stats = useMemo(() => {
    if (!defaultTeam) return null;
    const team = defaultTeam.trim().toLowerCase();
    
    // Filter matches involving the default team
    const teamMatches = matches.filter(m => 
      m.team_a_name.toLowerCase() === team || m.team_b_name.toLowerCase() === team
    );

    if (teamMatches.length === 0) return null;

    let wins = 0;
    let draws = 0;
    let losses = 0;
    let totalScored = 0;
    let totalConceded = 0;
    let totalGoals = 0;
    let totalPoints = 0;
    
    const scoredHistory = [];
    const concededHistory = [];

    // Chronological order for sparklines
    const sortedMatches = [...teamMatches].sort((a, b) => new Date(a.match_date) - new Date(b.match_date));

    sortedMatches.forEach(m => {
      const isTeamA = m.team_a_name.toLowerCase() === team;
      const scored = isTeamA ? (m.team_a_goals * 3 + m.team_a_points) : (m.team_b_goals * 3 + m.team_b_points);
      const conceded = isTeamA ? (m.team_b_goals * 3 + m.team_b_points) : (m.team_a_goals * 3 + m.team_a_points);
      
      totalGoals += isTeamA ? m.team_a_goals : m.team_b_goals;
      totalPoints += isTeamA ? m.team_a_points : m.team_b_points;

      totalScored += scored;
      totalConceded += conceded;
      scoredHistory.push(scored);
      concededHistory.push(conceded);

      if (scored > conceded) {
        wins++;
      } else if (scored < conceded) {
        losses++;
      } else {
        draws++;
      }
    });

    const played = teamMatches.length;
    const avgScored = (totalScored / played).toFixed(1);
    const avgConceded = (totalConceded / played).toFixed(1);
    
    // Scored / Conceded Ratio (Scored / Conceded * 100)
    const ratioScoredPercent = totalConceded > 0 
      ? Math.round((totalScored / totalConceded) * 100) 
      : totalScored > 0 ? 100 : 0;

    // Fill ratio for the progress bar (scored / total * 100)
    const fillPercent = totalScored + totalConceded > 0
      ? Math.round((totalScored / (totalScored + totalConceded)) * 100)
      : 50;

    const avgGoals = (totalGoals / played).toFixed(1);
    const avgPoints = (totalPoints / played).toFixed(1);

    return {
      wins,
      draws,
      losses,
      played,
      avgScored,
      avgConceded,
      ratioScoredPercent,
      fillPercent,
      scoredHistory,
      concededHistory,
      avgGoals,
      avgPoints
    };
  }, [matches, defaultTeam]);

  const handleSaveDefaultTeam = async () => {
    const trimmed = teamInput.trim();
    if (!trimmed) return;
    onDefaultTeamChange(trimmed);
    setEditing(false);
    
    // Try to persist default team in Firebase User document
    try {
      const user = await base44.auth.me();
      if (user) {
        const users = JSON.parse(localStorage.getItem('gaa_users') || '{}');
        if (users[user.email]) {
          users[user.email].default_team = trimmed;
          localStorage.setItem('gaa_users', JSON.stringify(users));
        }
        const currentUser = JSON.parse(localStorage.getItem('gaa_current_user') || '{}');
        currentUser.default_team = trimmed;
        localStorage.setItem('gaa_current_user', JSON.stringify(currentUser));
      }
    } catch (e) {
      console.warn("Failed to persist default team:", e);
    }
  };

  // Helper to render inline SVG sparkline
  const renderSparkline = (dataPoints, strokeColor) => {
    if (dataPoints.length < 2) return null;
    const width = 100;
    const height = 24;
    const maxVal = Math.max(...dataPoints, 10);
    const minVal = Math.min(...dataPoints, 0);
    const range = maxVal - minVal || 1;
    
    const points = dataPoints.map((val, index) => {
      const x = (index / (dataPoints.length - 1)) * width;
      const y = height - ((val - minVal) / range) * height + 2; // minor padding
      return `${x},${y}`;
    }).join(' ');

    return (
      <svg className="overflow-visible" width={width} height={height + 4} viewBox={`0 0 ${width} ${height + 4}`}>
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    );
  };

  return (
    <Card className="p-5 border-border/60 bg-card text-card-foreground rounded-2xl shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/40 mb-4">
        <div>
          {editing ? (
            <div className="flex items-center gap-2 mt-1">
              <Input
                value={teamInput}
                onChange={e => setTeamInput(e.target.value)}
                className="h-8 max-w-[200px] text-sm font-bold bg-muted/20"
                placeholder="Team name"
              />
              <Button size="sm" className="h-8 w-8 p-0 rounded-lg" onClick={handleSaveDefaultTeam}>
                <Check className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 mt-1">
              <span className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                <Trophy className="w-3 h-3" />
              </span>
              <h2 className="font-display font-bold text-lg text-foreground truncate max-w-[220px]">
                {defaultTeam || 'Ballygunner'} Stats
              </h2>
              <button 
                onClick={() => setEditing(true)}
                className="text-muted-foreground/60 hover:text-foreground transition-colors p-1"
                aria-label="Edit team name"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {!stats ? (
        <div className="text-center py-6 text-muted-foreground text-sm">
          No matches found for {defaultTeam}. Record matches to calculate statistics.
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top 4 Metric Cards */}
          <div className="grid grid-cols-4 gap-2">
            <div className="text-center bg-muted/30 p-2.5 rounded-xl border border-border/30 flex flex-col items-center justify-center">
              <Target className="w-4 h-4 text-teal-500 mb-1" />
              <p className="font-display font-extrabold text-lg text-foreground leading-none mb-1">{stats.played}</p>
              <p className="text-[8px] text-muted-foreground uppercase font-bold tracking-wider">Played</p>
            </div>
            <div className="text-center bg-muted/30 p-2.5 rounded-xl border border-border/30 flex flex-col items-center justify-center">
              <Trophy className="w-4 h-4 text-emerald-500 mb-1" />
              <p className="font-display font-extrabold text-lg text-foreground leading-none mb-1">{stats.wins}</p>
              <p className="text-[8px] text-muted-foreground uppercase font-bold tracking-wider">Wins</p>
            </div>
            <div className="text-center bg-muted/30 p-2.5 rounded-xl border border-border/30 flex flex-col items-center justify-center">
              <span className="text-muted-foreground text-sm font-extrabold leading-none mb-2">—</span>
              <p className="font-display font-extrabold text-lg text-foreground leading-none mb-1">{stats.draws}</p>
              <p className="text-[8px] text-muted-foreground uppercase font-bold tracking-wider">Draws</p>
            </div>
            <div className="text-center bg-muted/30 p-2.5 rounded-xl border border-border/30 flex flex-col items-center justify-center">
              <TrendingDown className="w-4 h-4 text-red-500 mb-1" />
              <p className="font-display font-extrabold text-lg text-foreground leading-none mb-1">{stats.losses}</p>
              <p className="text-[8px] text-muted-foreground uppercase font-bold tracking-wider">Losses</p>
            </div>
          </div>

          {/* Average Scored and Conceded */}
          <div className="grid grid-cols-2 gap-3">
            
            {/* Avg Scored Sparkline */}
            <div className="space-y-1 bg-muted/20 p-3 rounded-xl border border-border/30">
              <span className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> Avg Scored
              </span>
              <div className="flex flex-col items-center py-2">
                <p className="font-display font-extrabold text-2xl text-emerald-500 leading-none">{stats.avgScored}</p>
                <span className="text-[9px] font-semibold text-muted-foreground mt-1">pts/match</span>
              </div>
              <div className="w-full flex justify-center pt-2 border-t border-border/10">
                {renderSparkline(stats.scoredHistory, '#10b981')}
              </div>
            </div>

            {/* Avg Conceded Sparkline */}
            <div className="space-y-1 bg-muted/20 p-3 rounded-xl border border-border/30">
              <span className="text-[9px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-red-400" /> Avg Conceded
              </span>
              <div className="flex flex-col items-center py-2">
                <p className="font-display font-extrabold text-2xl text-red-500 leading-none">{stats.avgConceded}</p>
                <span className="text-[9px] font-semibold text-muted-foreground mt-1">pts/match</span>
              </div>
              <div className="w-full flex justify-center pt-2 border-t border-border/10">
                {renderSparkline(stats.concededHistory, '#f87171')}
              </div>
            </div>

          </div>

          {/* Scored / Conceded Ratio Status Bar */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-[11px] font-semibold">
              <span className="text-muted-foreground">Scored / Conceded Ratio</span>
              <span className="text-emerald-600 font-extrabold">{stats.ratioScoredPercent}%</span>
            </div>
            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden flex">
              <div 
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${stats.fillPercent}%` }}
              />
            </div>
          </div>

          {/* Bottom Bar: Avg Goals/Points */}
          <div className="bg-muted/30 border border-border/30 py-2.5 px-4 rounded-xl text-center text-xs text-muted-foreground font-medium">
            Avg per match: <span className="font-extrabold text-foreground">{stats.avgGoals} goals, {stats.avgPoints} points</span>
          </div>

        </div>
      )}
    </Card>
  );
}
