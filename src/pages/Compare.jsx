import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/baseClient';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { BarChart2, TrendingUp } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';

export default function Compare() {
  const { data: matches = [], isLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => base44.entities.Match.list('-match_date', 200),
  });

  // Unique team names
  const teamNames = useMemo(() => {
    const names = new Set();
    matches.forEach(m => { names.add(m.team_a_name); names.add(m.team_b_name); });
    return [...names].sort();
  }, [matches]);

  const [teamA, setTeamA] = useState('');
  const [teamB, setTeamB] = useState('');

  // Matches involving each team
  const teamMatches = (name) =>
    matches
      .filter(m => m.team_a_name === name || m.team_b_name === name)
      .sort((a, b) => new Date(a.match_date) - new Date(b.match_date));

  const getTotal = (m, name) => {
    if (m.team_a_name === name) return m.team_a_goals * 3 + m.team_a_points;
    return m.team_b_goals * 3 + m.team_b_points;
  };

  const getColor = (m, name) => {
    if (m.team_a_name === name) return m.team_a_color || '#3B82F6';
    return m.team_b_color || '#EF4444';
  };

  const summaryStats = (name) => {
    const ms = teamMatches(name);
    if (!ms.length) return null;
    const totals = ms.map(m => getTotal(m, name));
    const avg = (totals.reduce((a, b) => a + b, 0) / totals.length).toFixed(1);
    const wins = ms.filter(m => {
      const myTotal = getTotal(m, name);
      const opp = m.team_a_name === name ? m.team_b_goals * 3 + m.team_b_points : m.team_a_goals * 3 + m.team_a_points;
      return myTotal > opp;
    }).length;
    const color = ms.length ? getColor(ms[0], name) : '#888';
    return { avg, wins, played: ms.length, color };
  };

  // Chart data — rolling average per match date
  const chartData = useMemo(() => {
    if (!teamA && !teamB) return [];
    const allMatches = [...new Map(
      [...teamMatches(teamA), ...teamMatches(teamB)].map(m => [m.id, m])
    ).values()].sort((a, b) => new Date(a.match_date) - new Date(b.match_date));

    let sumA = 0, countA = 0, sumB = 0, countB = 0;
    return allMatches.map(m => {
      const point = { date: format(new Date(m.match_date), 'dd MMM yy') };
      if (teamA && (m.team_a_name === teamA || m.team_b_name === teamA)) {
        sumA += getTotal(m, teamA); countA++;
        point[teamA] = parseFloat((sumA / countA).toFixed(1));
      }
      if (teamB && (m.team_a_name === teamB || m.team_b_name === teamB)) {
        sumB += getTotal(m, teamB); countB++;
        point[teamB] = parseFloat((sumB / countB).toFixed(1));
      }
      return point;
    });
  }, [teamA, teamB, matches]);

  const statsA = teamA ? summaryStats(teamA) : null;
  const statsB = teamB ? summaryStats(teamB) : null;

  return (
    <div className="space-y-6 pb-28 sm:pb-0 select-none-tapping">
      <h1 className="font-display font-bold text-2xl flex items-center gap-2 text-foreground">
        <BarChart2 className="w-5 h-5 text-primary" />
        Team Comparison
      </h1>

      {isLoading ? (
        <div className="h-40 bg-muted/50 rounded-xl animate-pulse" />
      ) : teamNames.length < 2 ? (
        <p className="text-muted-foreground text-sm">Record at least two matches to compare teams.</p>
      ) : (
        <>
          {/* Team selectors */}
          <div className="grid grid-cols-2 gap-4 bg-card p-4 rounded-2xl border border-border/40 text-card-foreground">
            {[{ label: 'Team A', value: teamA, set: setTeamA, other: teamB },
              { label: 'Team B', value: teamB, set: setTeamB, other: teamA }].map(({ label, value, set, other }) => (
              <div key={label} className="space-y-1.5">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground font-bold">{label}</Label>
                <select
                  value={value}
                  onChange={e => set(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">Select team…</option>
                  {teamNames.filter(n => n !== other).map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {/* Summary cards */}
          {(statsA || statsB) && (
            <div className="grid grid-cols-2 gap-4">
              {[{ stats: statsA, name: teamA }, { stats: statsB, name: teamB }].map(({ stats, name }) => (
                <Card key={name || 'empty'} className="p-4 border-border/50 bg-card text-card-foreground">
                  {stats ? (
                    <>
                      <p className="font-display font-bold text-sm truncate mb-3" style={{ color: stats.color }}>{name}</p>
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground font-semibold">Played</span>
                          <span className="font-semibold text-foreground">{stats.played}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground font-semibold">Wins</span>
                          <span className="font-semibold text-foreground">{stats.wins}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground font-semibold">Avg pts</span>
                          <span className="font-semibold text-foreground">{stats.avg}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-muted-foreground text-sm text-center py-4">—</p>
                  )}
                </Card>
              ))}
            </div>
          )}

          {/* Chart */}
          {chartData.length > 0 && (teamA || teamB) && (
            <Card className="p-4 border-border/50 bg-card text-card-foreground">
              <p className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-4 font-bold">
                <TrendingUp className="w-3.5 h-3.5 text-primary" />
                Running Average Points per Match
              </p>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 4, left: -24 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 12, backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--card-foreground))', borderColor: 'hsl(var(--border))' }} />
                    <Legend wrapperStyle={{ fontSize: 11, color: 'hsl(var(--foreground))' }} />
                    {teamA && <Line type="monotone" dataKey={teamA} stroke={statsA?.color || '#3B82F6'} strokeWidth={2} dot={false} connectNulls />}
                    {teamB && <Line type="monotone" dataKey={teamB} stroke={statsB?.color || '#EF4444'} strokeWidth={2} dot={false} connectNulls />}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
