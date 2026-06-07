import { format, parseISO } from 'date-fns';
import { Card } from '@/components/ui/card';
import { Wifi, Calendar, Trash2 } from 'lucide-react';

export default function MatchCard({ match, onClick, onDelete }) {
  // Parse match_date
  let formattedDate = '';
  try {
    if (match.match_date) {
      const date = typeof match.match_date === 'string' ? parseISO(match.match_date) : new Date(match.match_date);
      formattedDate = format(date, 'dd MMM yyyy');
    }
  } catch (e) {
    console.error(e);
  }

  const totalA = (match.team_a_goals || 0) * 3 + (match.team_a_points || 0);
  const totalB = (match.team_b_goals || 0) * 3 + (match.team_b_points || 0);
  
  const statusLower = match.status?.toLowerCase();
  const isLive = statusLower === 'live';
  const isFinal = statusLower === 'final' || statusLower === 'completed';
  
  const colorA = match.team_a_color || '#3B82F6';
  const colorB = match.team_b_color || '#EF4444';

  return (
    <Card 
      onClick={onClick}
      className="cursor-pointer hover:shadow-md hover:border-primary/30 hover:bg-muted/5 transition-all duration-300 border-border/60 bg-card text-card-foreground p-5 rounded-2xl select-none-tapping"
    >
      {/* Date & FT/Live Status Badge */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-1.5 text-muted-foreground text-xs font-medium">
          <Calendar className="w-3.5 h-3.5 opacity-70" />
          <span>{formattedDate}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {isLive && (
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-red-500 animate-pulse bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
              <Wifi className="w-3 h-3" /> LIVE
            </span>
          )}
          {isFinal && (
            <span className="text-[10px] font-bold bg-muted text-muted-foreground px-2 py-0.5 rounded-md border border-border/40">FT</span>
          )}
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(match);
              }}
              className="p-1 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors ml-1"
              aria-label="Delete match"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Team names row */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center text-center mb-1">
        <p className="font-display font-bold text-sm tracking-tight text-foreground truncate px-2">{match.team_a_name}</p>
        <div className="w-8" />
        <p className="font-display font-bold text-sm tracking-tight text-foreground truncate px-2">{match.team_b_name}</p>
      </div>

      {/* Scores and VS row */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center text-center">
        {/* Team A Score */}
        <div className="flex items-center justify-center gap-1.5">
          <span className="text-sm font-bold animate-pulse" style={{ color: colorA }}>●</span>
          <span className="font-display font-extrabold text-xl tracking-tight" style={{ color: colorA }}>
            {match.team_a_goals}-{String(match.team_a_points).padStart(2, '0')} <span className="text-xs font-semibold text-muted-foreground/75 font-sans">({totalA})</span>
          </span>
        </div>

        <span className="text-[10px] font-bold text-muted-foreground/30 uppercase tracking-widest">VS</span>

        {/* Team B Score */}
        <div className="flex items-center justify-center gap-1.5">
          <span className="text-sm font-bold animate-pulse" style={{ color: colorB }}>●</span>
          <span className="font-display font-extrabold text-xl tracking-tight" style={{ color: colorB }}>
            {match.team_b_goals}-{String(match.team_b_points).padStart(2, '0')} <span className="text-xs font-semibold text-muted-foreground/75 font-sans">({totalB})</span>
          </span>
        </div>
      </div>
    </Card>
  );
}
