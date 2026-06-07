import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/baseClient';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Save, Trash2, Share2, PlusCircle, Clock, Bell, BellOff } from 'lucide-react';
import ScoreDisplay from '@/components/match/ScoreDisplay';
import ScoreControls from '@/components/match/ScoreControls';
import ColorPicker from '@/components/match/ColorPicker';
import LiveScorePanel from '@/components/match/LiveScorePanel';
import ScoreTimeline from '@/components/match/ScoreTimeline';
import LogScoreModal from '@/components/match/LogScoreModal';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '../App';

export default function MatchDetail() {
  const matchId = window.location.pathname.split('/').pop();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: match, isLoading } = useQuery({
    queryKey: ['match', matchId],
    queryFn: () => base44.entities.Match.filter({ id: matchId }),
    select: (data) => data[0],
  });

  const [teamAName, setTeamAName] = useState('');
  const [teamBName, setTeamBName] = useState('');
  const [teamAGoals, setTeamAGoals] = useState(0);
  const [teamAPoints, setTeamAPoints] = useState(0);
  const [teamBGoals, setTeamBGoals] = useState(0);
  const [teamBPoints, setTeamBPoints] = useState(0);
  const [teamAColor, setTeamAColor] = useState('#3B82F6');
  const [teamBColor, setTeamBColor] = useState('#EF4444');
  const [matchDate, setMatchDate] = useState('');
  const [status, setStatus] = useState('Live');
  const [showLogModal, setShowLogModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const isCreator = user && match && match.creator_uid === user.uid;
  const isSubscribed = user && user.subscribed_matches?.includes(matchId);

  useEffect(() => {
    if (match) {
      setTeamAName(match.team_a_name || '');
      setTeamBName(match.team_b_name || '');
      setTeamAGoals(match.team_a_goals || 0);
      setTeamAPoints(match.team_a_points || 0);
      setTeamBGoals(match.team_b_goals || 0);
      setTeamBPoints(match.team_b_points || 0);
      setTeamAColor(match.team_a_color || '#3B82F6');
      setTeamBColor(match.team_b_color || '#EF4444');
      
      // format date correctly for HTML input type="date" (yyyy-MM-dd)
      if (match.match_date) {
        const parsedDate = new Date(match.match_date);
        if (!isNaN(parsedDate.getTime())) {
          setMatchDate(format(parsedDate, 'yyyy-MM-dd'));
        }
      }
      setStatus(match.status || 'Live');
    }
  }, [match]);

  useEffect(() => {
    if (teamAName.trim().toLowerCase() === 'ballygunner') {
      setTeamAColor('#EF4444');
    }
  }, [teamAName, teamAColor]);

  useEffect(() => {
    if (teamBName.trim().toLowerCase() === 'ballygunner') {
      setTeamBColor('#EF4444');
    }
  }, [teamBName, teamBColor]);

  // Auto-Archive Trigger: When match status is Final and spectator is subscribed
  useEffect(() => {
    if (match && !isCreator && isSubscribed && match.status === 'Final') {
      base44.auth.addToWatchedHistory(matchId)
        .then(() => {
          alert("Match completed! This match has been added to your watched history.");
        })
        .catch((err) => {
          console.error("Error archiving watched match:", err);
        });
    }
  }, [match?.status, isCreator, isSubscribed, matchId]);

  const updateMutation = useMutation({
    mutationFn: (data) => base44.entities.Match.update(matchId, data),
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: ['match', matchId] });
      const previous = queryClient.getQueryData(['match', matchId]);
      queryClient.setQueryData(['match', matchId], (old) => old ? { ...old, ...newData } : old);
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(['match', matchId], context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      queryClient.invalidateQueries({ queryKey: ['match', matchId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => base44.entities.Match.delete(matchId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['matches'] });
      const previousMatches = queryClient.getQueryData(['matches']);
      queryClient.setQueryData(['matches'], (old) => old ? old.filter((m) => m.id !== matchId) : old);
      return { previousMatches };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousMatches) queryClient.setQueryData(['matches'], context.previousMatches);
    },
    onSuccess: () => {
      navigate('/');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
    },
  });

  const handleShare = () => {
    const url = `${window.location.origin}/live/${matchId}`;
    navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  const handleSubscribeToggle = async () => {
    if (!user) return;
    try {
      if (isSubscribed) {
        await base44.auth.unsubscribeFromMatch(matchId);
      } else {
        await base44.auth.subscribeToMatch(matchId);
      }
    } catch (e) {
      console.error("Failed to toggle subscription:", e);
    }
  };

  const handleLogScore = (event) => {
    const existing = match?.score_events || [];
    // Auto-calculate the runningScore if not provided
    let eventData = { ...event };
    if (!event.runningScore || event.runningScore === 'Score Updated') {
      // Calculate optimistic new running score
      let newGoalsA = teamAGoals;
      let newPointsA = teamAPoints;
      let newGoalsB = teamBGoals;
      let newPointsB = teamBPoints;
      
      const isTeamA = event.team === 'Team A' || event.team === 'team_a' || event.team === teamAName;
      if (isTeamA) {
        if (event.type === 'Goal') newGoalsA += 1;
        else if (event.type === 'Point') newPointsA += 1;
        else if (event.type === 'Penalty Goal') newGoalsA += 1;
      } else {
        if (event.type === 'Goal') newGoalsB += 1;
        else if (event.type === 'Point') newPointsB += 1;
        else if (event.type === 'Penalty Goal') newGoalsB += 1;
      }

      eventData.runningScore = `${newGoalsA}-${String(newPointsA).padStart(2, '0')} vs ${newGoalsB}-${String(newPointsB).padStart(2, '0')}`;
      
      // Update counters as well!
      setTeamAGoals(newGoalsA);
      setTeamAPoints(newPointsA);
      setTeamBGoals(newGoalsB);
      setTeamBPoints(newPointsB);
      
      updateMutation.mutate({
        score_events: [...existing, eventData],
        team_a_goals: newGoalsA,
        team_a_points: newPointsA,
        team_b_goals: newGoalsB,
        team_b_points: newPointsB
      });
    } else {
      updateMutation.mutate({ score_events: [...existing, eventData] });
    }
  };

  const handleSave = () => {
    updateMutation.mutate({
      team_a_name: teamAName.trim(),
      team_b_name: teamBName.trim(),
      team_a_goals: teamAGoals,
      team_a_points: teamAPoints,
      team_b_goals: teamBGoals,
      team_b_points: teamBPoints,
      team_a_color: teamAColor,
      team_b_color: teamBColor,
      match_date: matchDate,
      status: status.toLowerCase() === 'live' ? 'Live' : 'Final',
    });
  };

  // RENDER SPECTATOR VIEW
  if (match && !isCreator) {
    const statusLower = match.status?.toLowerCase();
    const isLive = statusLower === 'live';
    const totalA = (match.team_a_goals || 0) * 3 + (match.team_a_points || 0);
    const totalB = (match.team_b_goals || 0) * 3 + (match.team_b_points || 0);
    const colorA = match.team_a_color || '#3B82F6';
    const colorB = match.team_b_color || '#EF4444';

    return (
      <div className="space-y-6 select-none-tapping">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/">
              <Button variant="ghost" size="icon" className="rounded-xl">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
            <h1 className="font-display font-bold text-2xl text-foreground">Match Details</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={isSubscribed ? "outline" : "default"}
              size="sm"
              onClick={handleSubscribeToggle}
              className={`gap-1.5 font-bold transition-all duration-300 ${!isSubscribed && isLive ? 'animate-pulse shadow-md shadow-primary/20' : ''}`}
            >
              {isSubscribed ? (
                <>
                  <BellOff className="w-3.5 h-3.5" />
                  Unsubscribe
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  Subscribe
                </>
              )}
            </Button>
            <Button variant="outline" size="sm" className="gap-2 bg-card text-foreground" onClick={handleShare}>
              <Share2 className="w-3.5 h-3.5" />
              {copied ? 'Copied!' : 'Share'}
            </Button>
          </div>
        </div>

        {/* Live Status Header */}
        <div className="flex items-center justify-between bg-card p-4 rounded-xl border border-border/40 text-card-foreground">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground block">Match Status</span>
            <div className="flex items-center gap-2">
              {isLive ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                  <span className="text-xs font-bold text-red-500">Live Tracker</span>
                </>
              ) : (
                <span className="text-xs font-bold text-muted-foreground">Completed (Full Time)</span>
              )}
            </div>
          </div>
          {isLive && (
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-muted-foreground block">Real-Time Sync</span>
              <span className="text-xs text-primary font-medium flex items-center gap-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                Active updates
              </span>
            </div>
          )}
        </div>

        {/* Read-Only Scoreboard */}
        <Card className="p-6 border-border/50 bg-card text-card-foreground">
          {match.match_date && (
            <p className="text-center text-xs text-muted-foreground mb-4 font-semibold">
              {format(new Date(match.match_date), 'EEEE, dd MMMM yyyy')}
            </p>
          )}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-4">
            {/* Team A */}
            <div className="text-center space-y-1">
              <p className="font-display font-extrabold text-lg truncate" style={{ color: colorA }}>{match.team_a_name}</p>
              <p className="font-display font-black text-4xl sm:text-5xl" style={{ color: colorA }}>
                {match.team_a_goals}-{String(match.team_a_points).padStart(2, '0')} <span className="text-xl sm:text-2xl font-bold text-muted-foreground/75 font-sans">({totalA})</span>
              </p>
            </div>

            <span className="font-display font-bold text-muted-foreground/30 text-2xl px-2">VS</span>

            {/* Team B */}
            <div className="text-center space-y-1">
              <p className="font-display font-extrabold text-lg truncate" style={{ color: colorB }}>{match.team_b_name}</p>
              <p className="font-display font-black text-4xl sm:text-5xl" style={{ color: colorB }}>
                {match.team_b_goals}-{String(match.team_b_points).padStart(2, '0')} <span className="text-xl sm:text-2xl font-bold text-muted-foreground/75 font-sans">({totalB})</span>
              </p>
            </div>
          </div>
        </Card>

        {/* Timeline */}
        <Card className="p-5 border-border/50 space-y-4 bg-card text-card-foreground">
          <p className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 font-bold">
            <Clock className="w-3.5 h-3.5 text-primary" />
            Score Timeline
          </p>
          {match.score_events && match.score_events.length > 0 ? (
            <ScoreTimeline
              events={match.score_events}
              teamAName={match.team_a_name}
              teamBName={match.team_b_name}
              teamAColor={colorA}
              teamBColor={colorB}
            />
          ) : (
            <div className="text-center py-6 text-muted-foreground text-xs font-semibold">
              No score events logged yet.
            </div>
          )}
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Match not found.</p>
        <Link to="/" className="text-primary text-sm hover:underline mt-2 inline-block">← Back</Link>
      </div>
    );
  }

  const statusLower = status?.toLowerCase();
  const isLive = statusLower === 'live';
  const isFinal = statusLower === 'completed' || statusLower === 'final';

  return (
    <div className="space-y-6 select-none-tapping">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/">
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <h1 className="font-display font-bold text-2xl">Edit Match</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2 bg-card text-foreground" onClick={handleShare}>
            <Share2 className="w-3.5 h-3.5" />
            {copied ? 'Copied!' : 'Share'}
          </Button>
          <Button variant="destructive" size="sm" className="gap-2" onClick={() => deleteMutation.mutate()}>
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {/* Date & Status */}
      <div className="flex items-center gap-4 flex-wrap bg-card p-4 rounded-xl border border-border/40 text-card-foreground">
        <div className="flex-1 min-w-[200px] space-y-1">
          <Label className="text-[10px] uppercase font-bold text-muted-foreground">Match Date</Label>
          <Input
            type="date"
            value={matchDate}
            onChange={(e) => setMatchDate(e.target.value)}
            className="h-9"
          />
        </div>
        
        <div className="space-y-1.5">
          <Label className="text-[10px] uppercase font-bold text-muted-foreground block">Match Status</Label>
          <div className="flex gap-2">
            <Badge
              className={`cursor-pointer px-3 py-1 font-bold ${isLive ? 'bg-red-500 text-white' : 'bg-muted/50 text-muted-foreground'}`}
              onClick={() => setStatus('Live')}
            >
              LIVE
            </Badge>
            <Badge
              className={`cursor-pointer px-3 py-1 font-bold ${isFinal ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}`}
              onClick={() => setStatus('Final')}
            >
              Full Time
            </Badge>
          </div>
        </div>
      </div>

      {/* Score Board — mobile live panel */}
      <Card className="p-4 border-border/50 sm:hidden bg-card text-card-foreground">
        <LiveScorePanel
          teamAName={teamAName} teamBName={teamBName}
          teamAGoals={teamAGoals} teamAPoints={teamAPoints}
          teamBGoals={teamBGoals} teamBPoints={teamBPoints}
          teamAColor={teamAColor} teamBColor={teamBColor}
          onTeamAGoalsChange={setTeamAGoals} onTeamAPointsChange={setTeamAPoints}
          onTeamBGoalsChange={setTeamBGoals} onTeamBPointsChange={setTeamBPoints}
        />
      </Card>

      {/* Score Board — desktop */}
      <Card className="hidden sm:block p-6 border-border/50 bg-card text-card-foreground">
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-8">
          <div className="space-y-4">
            <Input value={teamAName} onChange={(e) => setTeamAName(e.target.value)} className="font-display font-bold text-center bg-card text-card-foreground" />
            <ScoreDisplay goals={teamAGoals} points={teamAPoints} color={teamAColor} />
            <ScoreControls goals={teamAGoals} points={teamAPoints} onGoalsChange={setTeamAGoals} onPointsChange={setTeamAPoints} color={teamAColor} />
            <ColorPicker value={teamAColor} onChange={setTeamAColor} label="Team Colour" />
          </div>
          <div className="flex flex-col items-center pt-14">
            <span className="font-display font-bold text-muted-foreground/30 text-2xl">VS</span>
          </div>
          <div className="space-y-4">
            <Input value={teamBName} onChange={(e) => setTeamBName(e.target.value)} className="font-display font-bold text-center bg-card text-card-foreground" />
            <ScoreDisplay goals={teamBGoals} points={teamBPoints} color={teamBColor} />
            <ScoreControls goals={teamBGoals} points={teamBPoints} onGoalsChange={setTeamBGoals} onPointsChange={setTeamBPoints} color={teamBColor} />
            <ColorPicker value={teamBColor} onChange={setTeamBColor} label="Team Colour" />
          </div>
        </div>
      </Card>

      <Button
        onClick={handleSave}
        disabled={updateMutation.isPending}
        className="w-full gap-2 font-bold"
      >
        <Save className="w-4 h-4" />
        {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
      </Button>

      {/* Score Timeline */}
      <Card className="p-5 border-border/50 space-y-4 bg-card text-card-foreground">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 font-semibold">
            <Clock className="w-3.5 h-3.5 text-primary" />
            Score Timeline
          </p>
          <Button size="sm" variant="outline" className="gap-1.5 text-xs bg-card text-foreground font-semibold" onClick={() => setShowLogModal(true)}>
            <PlusCircle className="w-3.5 h-3.5" />
            Log Score
          </Button>
        </div>
        <ScoreTimeline
          events={match?.score_events || []}
          teamAName={teamAName}
          teamBName={teamBName}
          teamAColor={teamAColor}
          teamBColor={teamBColor}
        />
      </Card>

      {showLogModal && (
        <LogScoreModal
          teamAName={teamAName}
          teamBName={teamBName}
          teamAColor={teamAColor}
          teamBColor={teamBColor}
          onLog={handleLogScore}
          onClose={() => setShowLogModal(false)}
        />
      )}
    </div>
  );
}
