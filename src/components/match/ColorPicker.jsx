import React from 'react';
import { Label } from '@/components/ui/label';

const PRESETS = [
  '#3B82F6', // Blue
  '#EF4444', // Red
  '#059669', // Emerald
  '#D97706', // Amber
  '#8B5CF6', // Purple
  '#111827', // Black
  '#9CA3AF', // Grey
];

export default function ColorPicker({ value = '#3B82F6', onChange, label }) {
  return (
    <div className="space-y-1.5 select-none-tapping">
      <Label className="text-[10px] uppercase font-bold text-muted-foreground">{label}</Label>
      <div className="flex items-center gap-2 flex-wrap">
        {PRESETS.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            className={`w-6 h-6 rounded-full border transition-all ${
              value.toLowerCase() === color.toLowerCase()
                ? 'scale-110 border-foreground shadow-sm'
                : 'border-transparent opacity-80 hover:opacity-100'
            }`}
            style={{ backgroundColor: color }}
            aria-label={`Select color ${color}`}
          />
        ))}
        {/* Custom hex input */}
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-6 h-6 p-0 rounded-full border border-border/50 cursor-pointer overflow-hidden bg-transparent"
          title="Custom color"
        />
      </div>
    </div>
  );
}
