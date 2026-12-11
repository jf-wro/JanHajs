import React, { useState, useEffect } from 'react';

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  unit: string;
  minLabel: string;
  maxLabel: string;
  decimals?: number;
  allowExceedMax?: boolean;
  hardMax?: number;
  labelCase?: 'upper' | 'normal';
}

export const SliderField: React.FC<SliderFieldProps> = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
  unit,
  minLabel,
  maxLabel,
  decimals = 0,
  allowExceedMax = true,
  hardMax,
  labelCase = 'upper',
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [rawText, setRawText] = useState('');

  const formatDisplay = (v: number) => {
    if (decimals > 0) {
      return v.toFixed(decimals).replace('.', ',');
    }
    return Math.round(v).toLocaleString('pl-PL');
  };

  useEffect(() => {
    if (!isEditing) {
      setRawText(formatDisplay(value));
    }
  }, [value, isEditing]);

  const clampedForSlider = Math.min(Math.max(value, min), max);
  const progressPercent = ((clampedForSlider - min) / (max - min)) * 100;

  const isOutOfRange = value > max || value < min;

  const commitText = (text: string) => {
    const cleaned = text.replace(/\s+/g, '').replace(',', '.');
    const parsed = parseFloat(cleaned);
    if (!Number.isNaN(parsed)) {
      const clampedMin = Math.max(min, parsed);
      let finalVal = allowExceedMax ? clampedMin : Math.min(max, clampedMin);
      if (hardMax !== undefined) {
        finalVal = Math.min(hardMax, finalVal);
      }
      const factor = Math.pow(10, decimals);
      onChange(Math.round(finalVal * factor) / factor);
    }
    setIsEditing(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <label
          className={
            labelCase === 'upper'
              ? 'text-[11px] font-bold tracking-wider text-slate-300 uppercase'
              : 'text-sm font-semibold text-slate-100'
          }
        >
          {label}
        </label>

        <div className="inline-flex items-center rounded-xl border border-white/14 bg-[#1E2330] px-3 py-1.5 transition-colors focus-within:border-[#0088FF] focus-within:ring-2 focus-within:ring-[#0088FF]/30">
          <input
            type="text"
            inputMode="decimal"
            value={isEditing ? rawText : formatDisplay(value)}
            onFocus={() => {
              setIsEditing(true);
              setRawText(
                decimals > 0
                  ? value.toFixed(decimals).replace('.', ',')
                  : String(value)
              );
            }}
            onChange={(e) => setRawText(e.target.value)}
            onBlur={() => commitText(rawText)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitText(rawText);
                (e.target as HTMLInputElement).blur();
              } else if (e.key === 'Escape') {
                setIsEditing(false);
                (e.target as HTMLInputElement).blur();
              }
            }}
            aria-label={label}
            className="w-20 bg-transparent text-right text-base sm:text-sm font-extrabold text-white tabular-nums outline-none"
          />
          <span className="ml-1.5 text-xs font-semibold text-slate-300 select-none">
            {unit}
          </span>
        </div>
      </div>

      <div className="pt-1">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={clampedForSlider}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="janhajs-slider"
          style={{
            background: `linear-gradient(to right, #0088FF 0%, #0088FF ${progressPercent}%, #2B3245 ${progressPercent}%, #2B3245 100%)`,
          }}
        />
        <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-400">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
        {isOutOfRange && (
          <p className="mt-1 text-[11px] font-semibold text-rose-400">
            Suwak wyje*ało
          </p>
        )}
      </div>
    </div>
  );
};
