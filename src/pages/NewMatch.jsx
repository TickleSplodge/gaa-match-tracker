import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/baseClient';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Save, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import ScoreDisplay from '@/components/match/ScoreDisplay';
import ScoreControls from '@/components/match/ScoreControls';
import ColorPicker from '@/components/match/ColorPicker';
import MatchupPicker from '@/components/match/MatchupPicker';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

export default function NewMatch() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [teamAName, setTeamAName] = useState('');
  const [teamBName, setTeamBName] = useState('');
  const [teamAGoals, setTeamAGoals] = useState(0);
  const [teamAPoints, setTeamAPoints] = useState(0);
  const [teamBGoals, setTeamBGoals] = useState(0);
  const [teamBPoints, setTeamBPoints] = useState(0);
  const [teamAColor, setTeamAColor] = useState('#3B82F6');
  const [teamBColor, setTeamBColor] = useState('#EF4444');
  const [matchDate, setMatchDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [showColors, setShowColors] = useState(false);

  useEffect(() => {
    base44.auth.me().then(user => {
      if (user?.default_team) setTeamAName(user.default_team);
    }).catch(() => {});
  }, []);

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

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Match.create(data),
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: ['matches'] });
      const previous = queryClient.getQueryData(['matches']);
      const optimistic = { id: `optimistic-${Date.now()}`, ...newData };
      queryClient.setQueryData(['matches'], (old) => old ? [optimistic, ...old] : [optimistic]);
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(['matches'], context.previous);
    },
    onSuccess: () => {
      navigate('/');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
    },
  });

  const handleSave = (status) => {
    if (!teamAName.trim() || !teamBName.trim()) return;
    createMutation.mutate({
      team_a_name: teamAName.trim(),
      team_b_name: teamBName.trim(),
      team_a_goals: teamAGoals,
      team_a_points: teamAPoints,
      team_b_goals: teamBGoals,
      team_b_points: teamBPoints,
      team_a_color: teamAColor,
      team_b_color: teamBColor,
      match_date: matchDate,
      status: status === 'completed' ? 'Final' : 'Live', // Map to DB requirements "Live" | "Final"
    });
  };

  const canSave = teamAName.trim() && teamBName.trim();

  return (
    <div className="pb-44 sm:pb-0 space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/">
          <Button variant="ghost" size="icon" className="rounded-xl">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="font-display font-bold text-2xl">New Match</h1>
      </div>

      {/* Recent matchup templates */}
      <MatchupPicker
        onSelect={({ teamA, teamB, colorA, colorB }) => {
          setTeamAName(teamA);
          setTeamBName(teamB);
          setTeamAColor(colorA);
          setTeamBColor(colorB);
        }}
      />

      {/* Date */}
      <div className="space-y-1.5">
        <Label className="text-xs uppercase tracking-wider text-muted-foreground">Match Date</Label>
        <Input
          type="date"
          value={matchDate}
          onChange={(e) => setMatchDate(e.target.value)}
          className="max-w-xs"
        />
      </div>

      {/* Score Board */}
      <Card className="p-4 sm:p-6 border-border/50 bg-card text-card-foreground">
        {/* Mobile: stacked layout */}
        <div className="flex flex-col gap-6 sm:hidden">
          <div className="space-y-4">
            <Input
              value={teamAName}
              onChange={(e) => setTeamAName(e.target.value)}
              placeholder="Home team name"
              className="font-display font-bold text-center bg-card text-card-foreground"
            />
            <ScoreDisplay goals={teamAGoals} points={teamAPoints} color={teamAColor} />
            <ScoreControls goals={teamAGoals} points={teamAPoints} onGoalsChange={setTeamAGoals} onPointsChange={setTeamAPoints} color={teamAColor} />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="font-display font-bold text-muted-foreground/40 text-sm">VS</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <div className="space-y-4">
            <Input
              value={teamBName}
              onChange={(e) => setTeamBName(e.target.value)}
              placeholder="Away team name"
              className="font-display font-bold text-center bg-card text-card-foreground"
            />
            <ScoreDisplay goals={teamBGoals} points={teamBPoints} color={teamBColor} />
            <ScoreControls goals={teamBGoals} points={teamBPoints} onGoalsChange={setTeamBGoals} onPointsChange={setTeamBPoints} color={teamBColor} />
          </div>
        </div>

        {/* Desktop: side-by-side layout */}
        <div className="hidden sm:grid grid-cols-[1fr_auto_1fr] items-start gap-8">
          <div className="space-y-4">
            <Input value={teamAName} onChange={(e) => setTeamAName(e.target.value)} placeholder="Home team name" className="font-display font-bold text-center bg-card text-card-foreground" />
            <ScoreDisplay goals={teamAGoals} points={teamAPoints} color={teamAColor} />
            <ScoreControls goals={teamAGoals} points={teamAPoints} onGoalsChange={setTeamAGoals} onPointsChange={setTeamAPoints} color={teamAColor} />
          </div>
          <div className="flex flex-col items-center pt-14">
            <span className="font-display font-bold text-muted-foreground/30 text-2xl">VS</span>
          </div>
          <div className="space-y-4">
            <Input value={teamBName} onChange={(e) => setTeamBName(e.target.value)} placeholder="Away team name" className="font-display font-bold text-center bg-card text-card-foreground" />
            <ScoreDisplay goals={teamBGoals} points={teamBPoints} color={teamBColor} />
            <ScoreControls goals={teamBGoals} points={teamBPoints} onGoalsChange={setTeamBGoals} onPointsChange={setTeamBPoints} color={teamBColor} />
          </div>
        </div>

        {/* Collapsible colour settings */}
        <div className="mt-5 border-t border-border/50 pt-4">
          <button
            type="button"
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setShowColors(v => !v)}
          >
            {showColors ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            Team Colours
          </button>
          {showColors && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <ColorPicker value={teamAColor} onChange={setTeamAColor} label={`${teamAName || 'Team A'} Colour`} />
              <ColorPicker value={teamBColor} onChange={setTeamBColor} label={`${teamBName || 'Team B'} Colour`} />
            </div>
          )}
        </div>
      </Card>

      {/* Actions — sticky on mobile above the 56px navbar, respects safe-area-inset-bottom */}
      <div
        className="fixed bottom-[56px] left-0 right-0 z-40 bg-background/95 backdrop-blur border-t border-border/40 flex gap-3 p-4 pb-safe sm:static sm:bottom-auto sm:bg-transparent sm:border-0 sm:backdrop-blur-none sm:p-0"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
      >
        <Button
          onClick={() => handleSave('completed')}
          disabled={!canSave || createMutation.isPending}
          className="flex-1 gap-2 font-bold"
          type="button"
        >
          <Save className="w-4 h-4" />
          {createMutation.isPending ? 'Saving…' : 'Save as Final'}
        </Button>
        <Button
          variant="outline"
          onClick={() => handleSave('live')}
          disabled={!canSave || createMutation.isPending}
          className="gap-2 font-semibold bg-card/80 text-foreground"
          type="button"
        >
          Save as Live
        </Button>
      </div>
    </div>
  );
}
