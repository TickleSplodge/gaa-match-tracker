import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/baseClient';
import { Link } from 'react-router-dom';
import { PlusCircle, Activity, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import MatchCard from '@/components/match/MatchCard';
import HomeTeamStats from '@/components/dashboard/HomeTeamStats';
import { useNavigate } from 'react-router-dom';
import usePullToRefresh from '@/hooks/usePullToRefresh';
import { useAuth } from '../App';

export default function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [defaultTeam, setDefaultTeam] = useState('Ballygunner');

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => base44.entities.Match.list('-match_date', 50),
  });

  useEffect(() => {
    base44.auth.me().then(user => {
      if (user?.default_team) setDefaultTeam(user.default_team);
    }).catch(() => {});
  }, []);

  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['matches'] });
  }, [queryClient]);
  
  const { pulling, pullY, refreshing } = usePullToRefresh(handleRefresh);
  const { user } = useAuth();

  // Live matches are visible to everyone so spectators can subscribe, but respect hidden matches
  const liveMatches = matches.filter(m => 
    m.status === 'Live' && 
    (!user || !user.hidden_matches?.includes(m.id))
  );

  // Recent completed matches follow the same visibility rules as the History page
  const recentMatches = matches.filter(m => {
    // Hide if match id is in user's hidden_matches array
    if (user?.hidden_matches?.includes(m.id)) return false;

    // Only display if creator_uid matches user, is null, or in watched_history
    const isUserMatch = user && (
      m.creator_uid === user.uid ||
      m.creator_uid === null ||
      !m.creator_uid ||
      user.watched_history?.includes(m.id)
    );
    return isUserMatch && m.status !== 'Live';
  }).slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Pull-to-refresh indicator */}
      {(pulling || refreshing) && (
        <div
          className="flex justify-center items-center transition-all duration-150"
          style={{ height: pullY || (refreshing ? 48 : 0), overflow: 'hidden' }}
        >
          <RefreshCw className={`w-5 h-5 text-primary ${refreshing ? 'animate-spin' : ''}`} />
        </div>
      )}
      {/* Hero */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight">
            Score<span className="text-primary">board</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Track GAA Hurling and Football matches & stats</p>
        </div>
        <Link to="/new-match">
          <Button className="gap-2 shadow-lg shadow-primary/20">
            <PlusCircle className="w-4 h-4" />
            New Match
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <HomeTeamStats
        matches={matches}
        defaultTeam={defaultTeam}
        onDefaultTeamChange={setDefaultTeam}
      />

      {/* Live Matches Section */}
      {liveMatches.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
            </span>
            <h2 className="font-display font-bold text-lg flex items-center gap-1.5 text-foreground">
              <Activity className="w-4 h-4 text-red-500" />
              Live Matches
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3">
            {liveMatches.map(match => (
              <MatchCard
                key={match.id}
                match={match}
                onClick={() => navigate(`/match/${match.id}`)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Recent Matches */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            Recent Matches
          </h2>
          {matches.filter(m => m.status !== 'Live').length > 6 && (
            <Link to="/history" className="text-xs text-primary font-medium hover:underline">
              View all →
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-3">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-muted/50 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : recentMatches.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-sm">No recent matches completed. Start tracking!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {recentMatches.map(match => (
              <MatchCard
                key={match.id}
                match={match}
                onClick={() => navigate(`/match/${match.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
