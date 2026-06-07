import React from 'react';

export default function ScoreTimeline({ events = [], teamAName, teamBName, teamAColor = '#3B82F6', teamBColor = '#EF4444' }) {
  if (!events || events.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        No score events logged yet.
      </div>
    );
  }

  // Sort events chronologically by minute
  const sortedEvents = [...events].sort((a, b) => a.minute - b.minute);

  return (
    <div className="relative flow-root mt-4">
      {/* Central vertical divider line */}
      <div className="absolute left-1/2 -ml-px h-full w-0.5 bg-border/25" aria-hidden="true" />
      
      <ul className="-mb-4">
        {sortedEvents.map((event, eventIdx) => {
          const isTeamA = event.team === 'Team A' || event.team === 'team_a' || event.team === teamAName;
          const eventColor = isTeamA ? teamAColor : teamBColor;
          
          return (
            <li key={eventIdx}>
              <div className="relative pb-3.5">
                {/* Timeline item grid */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  
                  {/* Left Side (Team A Events) */}
                  <div className="text-right">
                    {isTeamA ? (
                      <div className="flex items-center justify-end gap-2 pr-1.5">
                        <span className="text-[10px] font-semibold text-muted-foreground font-mono">{event.runningScore}</span>
                        <span 
                          className="inline-block font-display font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded border"
                          style={{ 
                            color: eventColor, 
                            borderColor: `${eventColor}25`, 
                            backgroundColor: `${eventColor}0b` 
                          }}
                        >
                          {event.type}
                        </span>
                      </div>
                    ) : (
                      <div className="h-4" /> // Empty placeholder
                    )}
                  </div>

                  {/* Center Node (Minute Marker) */}
                  <div className="relative flex items-center justify-center">
                    <span 
                      className="flex h-5 w-7 items-center justify-center rounded-md bg-muted border border-border/40 font-mono text-[9px] font-bold text-muted-foreground/80 shadow-sm"
                    >
                      {event.minute}'
                    </span>
                  </div>

                  {/* Right Side (Team B Events) */}
                  <div className="text-left">
                    {!isTeamA ? (
                      <div className="flex items-center justify-start gap-2 pl-1.5">
                        <span 
                          className="inline-block font-display font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded border"
                          style={{ 
                            color: eventColor, 
                            borderColor: `${eventColor}25`, 
                            backgroundColor: `${eventColor}0b` 
                          }}
                        >
                          {event.type}
                        </span>
                        <span className="text-[10px] font-semibold text-muted-foreground font-mono">{event.runningScore}</span>
                      </div>
                    ) : (
                      <div className="h-4" /> // Empty placeholder
                    )}
                  </div>

                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
