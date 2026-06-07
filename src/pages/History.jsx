import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { base44 } from '@/api/baseClient';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, History as HistoryIcon, RefreshCw, Search, X, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import MatchCard from '@/components/match/MatchCard';
import usePullToRefresh from '@/hooks/usePullToRefresh';

import { useAuth } from '../App';

export default function History() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const { user } = useAuth();
  const [matchToDelete, setMatchToDelete] = useState(null);

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => base44.entities.Match.list('-match_date', 100),
  });

  const deleteMutation = useMutation({
    mutationFn: async (match) => {
      if (!user) return;
      const isCreator = match.creator_uid === user.uid;
      const isWatched = user.watched_history?.includes(match.id);

      if (isCreator) {
        await base44.entities.Match.delete(match.id);
      } else if (isWatched) {
        await base44.auth.removeFromWatchedHistory(match.id);
      } else {
        await base44.auth.hideMatch(match.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      setMatchToDelete(null);
    },
    onError: (err) => {
      console.error("Failed to delete match:", err);
      alert("An error occurred while deleting the match from history.");
    }
  });

  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['matches'] });
  }, [queryClient]);
  
  const { pulling, pullY, refreshing } = usePullToRefresh(handleRefresh);

  const filtered = matches.filter(m => {
    // Hide if match id is in user's hidden_matches array
    if (user?.hidden_matches?.includes(m.id)) return false;

    // Only display if creator_uid matches user, is null, or in watched_history
    const isUserMatch = user && (
      m.creator_uid === user.uid ||
      m.creator_uid === null ||
      !m.creator_uid ||
      user.watched_history?.includes(m.id)
    );
    if (!isUserMatch) return false;

    const q = search.toLowerCase();
    const matchesSearch = !q || m.team_a_name.toLowerCase().includes(q) || m.team_b_name.toLowerCase().includes(q);
    
    // Extract yyyy-MM-dd from match_date string for safe alphabetical comparison
    const matchDateStr = m.match_date ? m.match_date.slice(0, 10) : '';
    
    const matchesFrom = !dateFrom || matchDateStr >= dateFrom;
    const matchesTo = !dateTo || matchDateStr <= dateTo;
    return matchesSearch && matchesFrom && matchesTo;
  });

  const clearFilters = () => { setSearch(''); setDateFrom(''); setDateTo(''); };
  const hasFilters = search || dateFrom || dateTo;

  return (
    <div className="space-y-6 select-none-tapping">
      {/* Pull-to-refresh indicator */}
      {(pulling || refreshing) && (
        <div
          className="flex justify-center items-center transition-all duration-150"
          style={{ height: pullY || (refreshing ? 48 : 0), overflow: 'hidden' }}
        >
          <RefreshCw className={`w-5 h-5 text-primary ${refreshing ? 'animate-spin' : ''}`} />
        </div>
      )}
      <div className="flex items-center gap-3">
        <Link to="/">
          <Button variant="ghost" size="icon" className="rounded-xl">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="font-display font-bold text-2xl flex items-center gap-2 text-foreground">
          <HistoryIcon className="w-5 h-5 text-primary" />
          Match History
        </h1>
      </div>

      {/* Filters */}
      <div className="space-y-3 bg-card p-4 rounded-2xl border border-border/40 text-card-foreground">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by team name…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-9"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">From</Label>
            <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">To</Label>
            <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>
        </div>
        {hasFilters && (
          <button onClick={clearFilters} className="text-xs text-primary font-semibold hover:underline block pt-1">
            Clear filters
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-32 bg-muted/50 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-sm">{hasFilters ? 'No matches found for these filters.' : 'No matches recorded yet.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map(match => (
            <MatchCard
              key={match.id}
              match={match}
              onClick={() => navigate(`/match/${match.id}`)}
              onDelete={(m) => setMatchToDelete(m)}
            />
          ))}
        </div>
      )}

      {/* Delete/Remove Confirmation Modal */}
      {matchToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-border/80 bg-card p-6 shadow-xl text-card-foreground select-none">
            <h3 className="font-display font-bold text-lg text-foreground flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-500" />
              {matchToDelete.creator_uid === user?.uid ? 'Permanently Delete Match?' : 'Remove from History?'}
            </h3>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              {matchToDelete.creator_uid === user?.uid 
                ? `You are the creator of "${matchToDelete.team_a_name} vs ${matchToDelete.team_b_name}". Deleting it will permanently remove it from the database for all users.`
                : user?.watched_history?.includes(matchToDelete.id)
                  ? `You watched "${matchToDelete.team_a_name} vs ${matchToDelete.team_b_name}". Removing it will clear it from your history list (it will remain in the database for the creator).`
                  : `Hiding "${matchToDelete.team_a_name} vs ${matchToDelete.team_b_name}" will remove it from your history list.`}
            </p>
            <div className="flex gap-2 mt-5">
              <Button
                variant="outline"
                onClick={() => setMatchToDelete(null)}
                className="flex-1"
                disabled={deleteMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => deleteMutation.mutate(matchToDelete)}
                className="flex-1 font-bold"
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
