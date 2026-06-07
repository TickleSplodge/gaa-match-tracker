import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X } from 'lucide-react';

export default function LogScoreModal({ teamAName, teamBName, teamAColor = '#3B82F6', teamBColor = '#EF4444', onLog, onClose }) {
  const [minute, setMinute] = useState(1);
  const [type, setType] = useState('Point'); // 'Goal' | 'Point' | 'Penalty Goal'
  const [selectedTeam, setSelectedTeam] = useState('Team A');
  const [runningScore, setRunningScore] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onLog({
      minute: Number(minute),
      type,
      team: selectedTeam,
      runningScore: runningScore.trim() || 'Score Updated'
    });
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        />

        {/* Modal content */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          transition={{ duration: 0.15 }}
          className="relative w-full max-w-sm z-10"
        >
          <Card className="p-6 shadow-xl border border-border/80 bg-card text-card-foreground">
            
            {/* Header */}
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-border/40">
              <h3 className="font-display font-bold text-lg text-foreground">Log Score Event</h3>
              <button 
                type="button" 
                onClick={onClose} 
                className="text-muted-foreground hover:text-foreground transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Select Team */}
              <div className="space-y-1.5">
                <Label className="text-xs uppercase font-bold text-muted-foreground">Team</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTeam('Team A')}
                    className={`py-2 px-3 rounded-xl border text-sm font-semibold transition-all ${
                      selectedTeam === 'Team A'
                        ? 'border-transparent text-white shadow-sm'
                        : 'border-border bg-transparent hover:bg-muted/10 text-foreground'
                    }`}
                    style={{ backgroundColor: selectedTeam === 'Team A' ? teamAColor : undefined }}
                  >
                    {teamAName || 'Team A'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedTeam('Team B')}
                    className={`py-2 px-3 rounded-xl border text-sm font-semibold transition-all ${
                      selectedTeam === 'Team B'
                        ? 'border-transparent text-white shadow-sm'
                        : 'border-border bg-transparent hover:bg-muted/10 text-foreground'
                    }`}
                    style={{ backgroundColor: selectedTeam === 'Team B' ? teamBColor : undefined }}
                  >
                    {teamBName || 'Team B'}
                  </button>
                </div>
              </div>

              {/* Event Type */}
              <div className="space-y-1.5">
                <Label className="text-xs uppercase font-bold text-muted-foreground">Event Type</Label>
                <div className="grid grid-cols-3 gap-2">
                  {['Point', 'Goal', 'Penalty Goal'].map((evt) => (
                    <button
                      key={evt}
                      type="button"
                      onClick={() => setType(evt)}
                      className={`py-1.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                        type === evt
                          ? 'bg-primary border-transparent text-primary-foreground shadow-sm'
                          : 'border-border bg-transparent hover:bg-muted/10 text-foreground'
                      }`}
                    >
                      {evt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Game Minute */}
              <div className="space-y-1.5">
                <Label htmlFor="minute" className="text-xs uppercase font-bold text-muted-foreground">Match Minute</Label>
                <Input
                  id="minute"
                  type="number"
                  min="1"
                  max="120"
                  required
                  value={minute}
                  onChange={(e) => setMinute(Math.max(1, Number(e.target.value)))}
                  className="bg-card text-foreground"
                />
              </div>

              {/* Running Score Display */}
              <div className="space-y-1.5">
                <Label htmlFor="runningScore" className="text-xs uppercase font-bold text-muted-foreground">
                  Running Score (Optional)
                </Label>
                <Input
                  id="runningScore"
                  placeholder="e.g. 1-02 vs 0-04"
                  value={runningScore}
                  onChange={(e) => setRunningScore(e.target.value)}
                  className="bg-card text-foreground"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  Log Event
                </Button>
              </div>

            </form>

          </Card>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
