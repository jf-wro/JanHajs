import React, { useState } from 'react';
import { YearlyPoint } from '../utils/calculator';
import {
  formatAxisLabel,
  formatPLN,
  formatPercent,
  formatShortPLN,
  formatSignedPLN,
  formatSignedPercent,
  pluralYears,
} from '../utils/format';

interface GrowthChartProps {
  data: YearlyPoint[];
  includeInflation: boolean;
  annualInflationRate: number;
  taxRate: number;
}

function computeNiceMax(rawMax: number): number {
  if (rawMax <= 0) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const normalized = rawMax / magnitude;
  let niceNormalized: number;
  if (normalized <= 1.2) niceNormalized = 1.2;
  else if (normalized <= 1.5) niceNormalized = 1.5;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 3) niceNormalized = 3;
  else if (normalized <= 4.5) niceNormalized = 4.5;
  else if (normalized <= 6) niceNormalized = 6;
  else if (normalized <= 7.5) niceNormalized = 7.5;
  else if (normalized <= 9) niceNormalized = 9;
  else niceNormalized = 12;

  return niceNormalized * magnitude;
}

export const GrowthChart: React.FC<GrowthChartProps> = ({
  data,
  includeInflation,
  annualInflationRate,
  taxRate,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const hasNegativeProfit = data.some((d) => d.profit < 0);
  const hasTax = data.some((d) => d.taxAmount > 0);

  const maxDataValue = Math.max(
    ...data.map((d) => Math.max(d.total + d.taxAmount, d.contributions)),
    1
  );
  const yMax = computeNiceMax(maxDataValue * 1.12);
  const yTicks = [yMax, (yMax * 2) / 3, yMax / 3, 0];

  const totalYears = data.length;
  const lastPoint = data[totalYears - 1];

  const xStep =
    totalYears <= 10 ? 2 : totalYears <= 25 ? 5 : totalYears <= 40 ? 10 : 10;

  const hoveredPoint = hoveredIdx !== null ? data[hoveredIdx] : null;
  const tooltipAlignRight =
    hoveredIdx !== null && hoveredIdx > totalYears * 0.62;

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold tracking-wider text-slate-300 uppercase">
          Jak rośnie kapitał
        </h3>
        <div className="flex flex-wrap items-center gap-3.5 text-xs font-medium text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#94A3B8]" />
            Wpłaty
          </span>
          {hasNegativeProfit ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
              Strata realna
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0088FF]" />
              {hasTax ? 'Zysk netto' : 'Zysk'}
            </span>
          )}
          {hasTax && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-orange-400" />
              Podatek ({formatPercent(taxRate, taxRate % 1 === 0 ? 0 : 1)})
            </span>
          )}
        </div>
      </div>

      {/* Chart area */}
      <div className="relative mt-5 flex min-h-56 flex-1 select-none">
        {/* Y-axis labels */}
        <div className="flex w-15 shrink-0 flex-col justify-between pr-2.5 pb-6 text-right text-[11px] font-medium text-slate-400 tabular-nums">
          {yTicks.map((tick, i) => (
            <span key={i} className="leading-none">
              {formatAxisLabel(tick)}
            </span>
          ))}
        </div>

        {/* Plot container */}
        <div className="relative flex-1 pb-6">
          {/* Horizontal grid lines */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            {yTicks.map((_, i) => (
              <div
                key={i}
                className={`w-full border-t ${
                  i === yTicks.length - 1
                    ? 'border-white/15'
                    : 'border-white/[0.08]'
                }`}
              />
            ))}
          </div>

          {/* Final value label */}
          {lastPoint && (
            <div className="pointer-events-none absolute -top-6 right-0 z-10 text-xs font-bold text-white tabular-nums">
              {formatShortPLN(lastPoint.total)}
            </div>
          )}

          {/* Bars */}
          <div
            className="relative z-10 flex h-full items-end gap-[2px] sm:gap-[3px]"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {data.map((point, idx) => {
              const isHovered = hoveredIdx === idx;
              const isLoss = point.profit < 0;

              const contribPct = (point.contributions / yMax) * 100;
              const profitPct = isLoss
                ? (Math.abs(point.profit) / yMax) * 100
                : (point.profit / yMax) * 100;
              const taxPct = (point.taxAmount / yMax) * 100;
              const totalPct = (Math.max(point.total, 0) / yMax) * 100;

              return (
                <div
                  key={point.year}
                  className="group relative flex h-full flex-1 flex-col justify-end cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() =>
                    setHoveredIdx((prev) => (prev === idx ? null : idx))
                  }
                >
                  {/* Hover column highlight */}
                  <div
                    className={`pointer-events-none absolute inset-0 rounded-t-xs transition-colors ${
                      isHovered ? 'bg-white/[0.05]' : ''
                    }`}
                  />

                  {isLoss ? (
                    <div className="relative flex w-full flex-col justify-end h-full">
                      <div
                        className="w-full rounded-t-[2px] bg-rose-500/85 transition-all duration-150"
                        style={{ height: `${Math.min(profitPct, 100)}%` }}
                      />
                      <div
                        className={`w-full border-t border-[#14171F]/60 transition-all duration-150 ${
                          isHovered ? 'bg-[#CBD5E1]' : 'bg-[#94A3B8]'
                        }`}
                        style={{ height: `${Math.min(totalPct, 100)}%` }}
                      />
                    </div>
                  ) : (
                    <div className="relative flex w-full flex-col justify-end h-full">
                      {point.taxAmount > 0 && (
                        <div
                          className={`w-full rounded-t-[2px] transition-all duration-150 ${
                            isHovered ? 'bg-orange-400' : 'bg-orange-500/90'
                          }`}
                          style={{ height: `${Math.min(taxPct, 100)}%` }}
                        />
                      )}
                      {point.profit > 0 && (
                        <div
                          className={`w-full transition-all duration-150 ${
                            point.taxAmount === 0
                              ? 'rounded-t-[2px]'
                              : 'border-t border-[#14171F]/60'
                          } ${isHovered ? 'bg-[#38A8FF]' : 'bg-[#0088FF]'}`}
                          style={{ height: `${Math.min(profitPct, 100)}%` }}
                        />
                      )}
                      <div
                        className={`w-full transition-all duration-150 ${
                          point.profit === 0 && point.taxAmount === 0
                            ? 'rounded-t-[2px]'
                            : 'border-t border-[#14171F]/60'
                        } ${isHovered ? 'bg-[#CBD5E1]' : 'bg-[#94A3B8]'}`}
                        style={{ height: `${Math.min(contribPct, 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* X-axis ticks */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center text-[11px] font-medium text-slate-400">
            {data.map((point, idx) => {
              const isLast = idx === totalYears - 1;
              const isTick =
                point.year % xStep === 0 &&
                !isLast &&
                totalYears - point.year >= 2;
              return (
                <div
                  key={point.year}
                  className="flex-1 text-center leading-none"
                >
                  {isLast ? (
                    <span className="font-bold text-white whitespace-nowrap">
                      {point.year} {pluralYears(point.year)}
                    </span>
                  ) : isTick ? (
                    <span>{point.year}</span>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Floating Dark Glass Tooltip */}
          {hoveredPoint && hoveredIdx !== null && (
            <div
              className="pointer-events-none absolute top-4 z-30 w-60 rounded-2xl border border-white/15 bg-[#1B202E]/95 p-3.5 shadow-2xl shadow-black/70 backdrop-blur-md transition-all duration-100"
              style={{
                left: tooltipAlignRight
                  ? undefined
                  : `${Math.min(
                      ((hoveredIdx + 0.5) / totalYears) * 100,
                      50
                    )}%`,
                right: tooltipAlignRight
                  ? `${Math.min(
                      ((totalYears - hoveredIdx - 0.5) / totalYears) * 100,
                      50
                    )}%`
                  : undefined,
              }}
            >
              <div className="mb-2 text-xs font-bold text-white">
                Po {hoveredPoint.year}{' '}
                {hoveredPoint.year === 1 ? 'roku' : 'latach'}
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-300">
                    <span className="h-2 w-2 rounded-xs bg-[#94A3B8]" />
                    Wpłaty
                  </span>
                  <span className="font-bold text-white tabular-nums">
                    {formatPLN(hoveredPoint.contributions)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-300">
                    <span
                      className={`h-2 w-2 rounded-xs ${
                        hoveredPoint.profit < 0
                          ? 'bg-rose-500'
                          : 'bg-[#0088FF]'
                      }`}
                    />
                    {hoveredPoint.profit < 0
                      ? 'Strata'
                      : hoveredPoint.taxAmount > 0
                      ? 'Zysk netto'
                      : 'Zysk'}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      hoveredPoint.profit < 0
                        ? 'text-rose-400'
                        : 'text-[#4FB3FF]'
                    }`}
                  >
                    {formatSignedPLN(hoveredPoint.profit)}
                  </span>
                </div>
                {hoveredPoint.taxAmount > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-400">
                      <span className="h-2 w-2 rounded-xs bg-orange-400" />
                      Podatek ({formatPercent(taxRate, taxRate % 1 === 0 ? 0 : 1)})
                    </span>
                    <span className="font-semibold text-orange-400 tabular-nums">
                      -{formatPLN(hoveredPoint.taxAmount)}
                    </span>
                  </div>
                )}
                {includeInflation && annualInflationRate > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <span className="h-2 w-2 rounded-xs bg-amber-400" />
                      Skumulowana inflacja
                    </span>
                    <span className="font-bold text-rose-400 tabular-nums">
                      -{formatPLN(hoveredPoint.inflationEaten)}
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
                <span className="font-bold text-white">
                  {hoveredPoint.taxAmount > 0 ? 'Na rękę' : 'Razem'}
                </span>
                <div className="text-right tabular-nums">
                  <span className="font-bold text-white">
                    {formatPLN(hoveredPoint.total)}
                  </span>
                  {hoveredPoint.contributions > 0 && (
                    <span
                      className={`ml-1.5 text-[10px] font-semibold ${
                        hoveredPoint.profit < 0
                          ? 'text-rose-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      (
                      {formatSignedPercent(
                        (hoveredPoint.profit / hoveredPoint.contributions) * 100
                      )}
                      )
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Stan oszczędności na koniec każdego roku. Najedź na słupek, aby zobaczyć
        szczegóły.
      </p>
    </div>
  );
};
