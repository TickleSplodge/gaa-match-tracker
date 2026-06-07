import { useEffect, useState } from 'react';
import { base44 } from '@/api/baseClient';
import { Badge } from '@/components/ui/badge';
import ScoreTimeline from '@/components/match/ScoreTimeline';
import { format } from 'date-fns';
import { Wifi } from 'lucide-react';

export default function LiveMatch() {
  const matchId = window.location.pathname.split('/').pop();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial load
    base44.entities.Match.filter({ id: matchId })
      .then(data => { setMatch(data[0] || null); setLoading(false); })
      .catch(() => setLoading(false));

    // Real-time subscription
    const unsub = base44.entities.Match.subscribe(event => {
      if (event.id === matchId) {
        setMatch(event.data);
      }
    });
    return unsub;
  }, [matchId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <p className="text-muted-foreground">Match not found.</p>
      </div>
    );
  }

  const totalA = match.team_a_goals * 3 + match.team_a_points;
  const totalB = match.team_b_goals * 3 + match.team_b_points;
  const colorA = match.team_a_color || '#3B82F6';
  const colorB = match.team_b_color || '#EF4444';
  
  const statusLower = match.status?.toLowerCase();
  const isLive = statusLower === 'live';
  const isFinal = statusLower === 'completed' || statusLower === 'final';

  return (
    <div className="min-h-screen bg-background flex flex-col items-center py-8 px-4 text-foreground">
      <div className="w-full max-w-lg space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="font-display font-bold text-sm text-muted-foreground">GAA Match Tracker</span>
          <div className="flex items-center gap-1.5">
            {isLive && (
              <span className="flex items-center gap-1 text-xs font-semibold text-red-500 animate-pulse bg-red-500/10 px-2 py-0.5 rounded-full">
                <Wifi className="w-3.5 h-3.5" /> LIVE
              </span>
            )}
            {isFinal && (
              <Badge variant="secondary" className="font-bold">Full Time</Badge>
            )}
          </div>
        </div>

        {/* Scoreboard */}
        <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-md text-card-foreground">
          {match.match_date && (
            <p className="text-center text-xs text-muted-foreground mb-4 font-medium">
              {format(new Date(match.match_date), 'EEEE, dd MMMM yyyy')}
            </p>
          )}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            {/* Team A */}
            <div className="text-center space-y-1">
              <p className="font-display font-bold text-sm truncate" style={{ color: colorA }}>{match.team_a_name}</p>
              <p className="font-display font-bold text-4xl" style={{ color: colorA }}>
                {match.team_a_goals}-{String(match.team_a_points).padStart(2, '0')} <span className="text-lg font-bold text-muted-foreground/75 font-sans">({totalA})</span>
              </p>
            </div>

            <span className="font-display font-bold text-muted-foreground/30 text-xl">VS</span>

            {/* Team B */}
            <div className="text-center space-y-1">
              <p className="font-display font-bold text-sm truncate" style={{ color: colorB }}>{match.team_b_name}</p>
              <p className="font-display font-bold text-4xl" style={{ color: colorB }}>
                {match.team_b_goals}-{String(match.team_b_points).padStart(2, '0')} <span className="text-lg font-bold text-muted-foreground/75 font-sans">({totalB})</span>
              </p>
            </div>
          </div>
        </div>

        {/* Timeline */}
        {match.score_events && match.score_events.length > 0 && (
          <div className="rounded-2xl border border-border/50 bg-card p-5 shadow-md text-card-foreground">
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-4 text-center font-bold">Score Timeline</p>
            <ScoreTimeline
              events={match.score_events}
              teamAName={match.team_a_name}
              teamBName={match.team_b_name}
              teamAColor={colorA}
              teamBColor={colorB}
            />
          </div>
        )}

        <p className="text-center text-[10px] text-muted-foreground font-semibold">Updates automatically in real time</p>
      </div>
    </div>
  );
}
