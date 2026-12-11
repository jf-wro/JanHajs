import { useEffect, useMemo, useState } from 'react';
import { calculateSavings } from './utils/calculator';
import {
  formatPLN,
  formatPercent,
  formatSignedPLN,
  formatSignedPercent,
  pluralYears,
  pluralYearsLocative,
} from './utils/format';
import { SliderField } from './components/SliderField';
import { FleaCard } from './components/FleaCard';
import { GrowthChart } from './components/GrowthChart';

const STORAGE_KEY = 'janhajs:settings:v1';

interface SavedSettings {
  monthlyDeposit: number;
  initialCapital: number;
  years: number;
  annualReturnRate: number;
  includeInflation: boolean;
  annualInflationRate: number;
  includeTax: boolean;
  taxRate: number;
}

const DEFAULT_SETTINGS: SavedSettings = {
  monthlyDeposit: 500,
  initialCapital: 0,
  years: 20,
  annualReturnRate: 8.0,
  includeInflation: false,
  annualInflationRate: 2.5,
  includeTax: false,
  taxRate: 19,
};

function loadSavedSettings(): SavedSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SavedSettings>;
    return {
      monthlyDeposit:
        typeof parsed.monthlyDeposit === 'number' &&
        Number.isFinite(parsed.monthlyDeposit) &&
        parsed.monthlyDeposit >= 0
          ? parsed.monthlyDeposit
          : DEFAULT_SETTINGS.monthlyDeposit,
      initialCapital:
        typeof parsed.initialCapital === 'number' &&
        Number.isFinite(parsed.initialCapital) &&
        parsed.initialCapital >= 0
          ? parsed.initialCapital
          : DEFAULT_SETTINGS.initialCapital,
      years:
        typeof parsed.years === 'number' &&
        Number.isFinite(parsed.years) &&
        parsed.years >= 1 &&
        parsed.years <= 100
          ? Math.round(parsed.years)
          : DEFAULT_SETTINGS.years,
      annualReturnRate:
        typeof parsed.annualReturnRate === 'number' &&
        Number.isFinite(parsed.annualReturnRate) &&
        parsed.annualReturnRate >= 0
          ? parsed.annualReturnRate
          : DEFAULT_SETTINGS.annualReturnRate,
      includeInflation:
        typeof parsed.includeInflation === 'boolean'
          ? parsed.includeInflation
          : DEFAULT_SETTINGS.includeInflation,
      annualInflationRate:
        typeof parsed.annualInflationRate === 'number' &&
        Number.isFinite(parsed.annualInflationRate) &&
        parsed.annualInflationRate >= 0
          ? parsed.annualInflationRate
          : DEFAULT_SETTINGS.annualInflationRate,
      includeTax:
        typeof parsed.includeTax === 'boolean'
          ? parsed.includeTax
          : DEFAULT_SETTINGS.includeTax,
      taxRate:
        typeof parsed.taxRate === 'number' &&
        Number.isFinite(parsed.taxRate) &&
        parsed.taxRate >= 0 &&
        parsed.taxRate <= 50
          ? parsed.taxRate
          : DEFAULT_SETTINGS.taxRate,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  const initial = useMemo(() => loadSavedSettings(), []);

  const [monthlyDeposit, setMonthlyDeposit] = useState(initial.monthlyDeposit);
  const [initialCapital, setInitialCapital] = useState(initial.initialCapital);
  const [years, setYears] = useState(initial.years);
  const [annualReturnRate, setAnnualReturnRate] = useState(
    initial.annualReturnRate
  );
  const [includeInflation, setIncludeInflation] = useState(
    initial.includeInflation
  );
  const [annualInflationRate, setAnnualInflationRate] = useState(
    initial.annualInflationRate
  );
  const [inflationInputText, setInflationInputText] = useState(
    initial.annualInflationRate.toFixed(1).replace('.', ',')
  );
  const [isEditingInflation, setIsEditingInflation] = useState(false);

  const [includeTax, setIncludeTax] = useState(initial.includeTax);
  const [taxRate, setTaxRate] = useState(initial.taxRate);
  const [taxInputText, setTaxInputText] = useState(
    initial.taxRate % 1 === 0
      ? String(initial.taxRate)
      : initial.taxRate.toFixed(1).replace('.', ',')
  );
  const [isEditingTax, setIsEditingTax] = useState(false);

  useEffect(() => {
    try {
      const payload: SavedSettings = {
        monthlyDeposit,
        initialCapital,
        years,
        annualReturnRate,
        includeInflation,
        annualInflationRate,
        includeTax,
        taxRate,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [
    monthlyDeposit,
    initialCapital,
    years,
    annualReturnRate,
    includeInflation,
    annualInflationRate,
    includeTax,
    taxRate,
  ]);

  const result = useMemo(
    () =>
      calculateSavings({
        monthlyDeposit,
        initialCapital,
        years,
        annualReturnRate,
        includeInflation,
        annualInflationRate,
        includeTax,
        taxRate,
      }),
    [
      monthlyDeposit,
      initialCapital,
      years,
      annualReturnRate,
      includeInflation,
      annualInflationRate,
      includeTax,
      taxRate,
    ]
  );

  const commitInflationText = (raw: string) => {
    const parsed = parseFloat(raw.replace(/\s+/g, '').replace(',', '.'));
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(30, Math.max(0, Math.round(parsed * 10) / 10));
      setAnnualInflationRate(clamped);
      setInflationInputText(clamped.toFixed(1).replace('.', ','));
    } else {
      setInflationInputText(annualInflationRate.toFixed(1).replace('.', ','));
    }
    setIsEditingInflation(false);
  };

  const commitTaxText = (raw: string) => {
    const parsed = parseFloat(raw.replace(/\s+/g, '').replace(',', '.'));
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(50, Math.max(0, Math.round(parsed * 10) / 10));
      setTaxRate(clamped);
      setTaxInputText(
        clamped % 1 === 0 ? String(clamped) : clamped.toFixed(1).replace('.', ',')
      );
    } else {
      setTaxInputText(
        taxRate % 1 === 0 ? String(taxRate) : taxRate.toFixed(1).replace('.', ',')
      );
    }
    setIsEditingTax(false);
  };

  const inflationSliderPct = (Math.min(annualInflationRate, 15) / 15) * 100;
  const taxSliderPct = (Math.min(taxRate, 40) / 40) * 100;
  const formattedTaxRate =
    taxRate % 1 === 0 ? `${taxRate}%` : formatPercent(taxRate);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0B0D12] px-4 py-8 sm:px-6 lg:py-12">
      {/* Subtle Revolut-style radial ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(0,117,235,0.16),transparent_68%)]"
      />

      <div className="relative mx-auto max-w-5xl">
        {/* Header / Branding */}
        <header className="mb-8 text-center">
          <div className="mb-3 inline-flex flex-wrap items-center justify-center gap-2.5">
            <span className="text-2xl font-black tracking-tight text-white">
              JanHajs
            </span>
            <span className="rounded-full border border-[#0075EB]/40 bg-[#0075EB]/15 px-3 py-0.5 text-[11px] font-bold tracking-wider text-[#5CB2FF] uppercase">
              Kalkulator oszczędzania
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Kalkulator liczący obrzydliwe bogactwo Janka
          </h1>
        </header>

        {/* Main 2-column equal-height layout */}
        <main className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          {/* Left Panel: Inputs */}
          <section className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#14171F] p-6 shadow-2xl shadow-black/40">
            <div className="space-y-6">
              <SliderField
                label="Miesięczna wpłata"
                value={monthlyDeposit}
                min={0}
                max={10000}
                step={50}
                onChange={setMonthlyDeposit}
                unit="zł"
                minLabel="0 zł"
                maxLabel="10 000 zł"
              />

              <SliderField
                label="Kapitał na start"
                value={initialCapital}
                min={0}
                max={200000}
                step={1000}
                onChange={setInitialCapital}
                unit="zł"
                minLabel="0 zł"
                maxLabel="200 tys. zł"
              />

              <SliderField
                label="Okres oszczędzania"
                value={years}
                min={1}
                max={30}
                step={1}
                onChange={(v) => setYears(Math.max(1, Math.round(v)))}
                unit={pluralYears(years)}
                minLabel="1 rok"
                maxLabel="30 lat"
                allowExceedMax={true}
                hardMax={100}
              />

              <hr className="border-white/[0.06]" />

              <SliderField
                label="Ustaw własną stopę zwrotu"
                value={annualReturnRate}
                min={0}
                max={15}
                step={0.1}
                decimals={1}
                onChange={setAnnualReturnRate}
                unit="%"
                minLabel="0%"
                maxLabel="15% rocznie"
                labelCase="normal"
              />

              <hr className="border-white/[0.06]" />

              {/* Inflation toggle + editable annual rate */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={includeInflation}
                    onClick={() => setIncludeInflation((v) => !v)}
                    className="flex items-start gap-3 text-left cursor-pointer group"
                  >
                    <span
                      className={`mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                        includeInflation ? 'bg-[#0075EB]' : 'bg-[#252A38]'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          includeInflation ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-white group-hover:text-slate-100">
                        Uwzględnij inflację
                      </span>
                      <span className="block text-xs text-slate-400 mt-0.5">
                        Dzisiejsza wartość pieniądza
                      </span>
                    </span>
                  </button>

                  <div className="inline-flex shrink-0 items-center rounded-xl border border-white/10 bg-[#1B1F2B] px-2.5 py-1.5 focus-within:border-[#0075EB] focus-within:ring-2 focus-within:ring-[#0075EB]/25">
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label="Średnia inflacja roczna"
                      value={
                        isEditingInflation
                          ? inflationInputText
                          : annualInflationRate.toFixed(1).replace('.', ',')
                      }
                      onFocus={() => {
                        setIsEditingInflation(true);
                        setInflationInputText(
                          annualInflationRate.toFixed(1).replace('.', ',')
                        );
                      }}
                      onChange={(e) => setInflationInputText(e.target.value)}
                      onBlur={() => commitInflationText(inflationInputText)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          commitInflationText(inflationInputText);
                          (e.target as HTMLInputElement).blur();
                        } else if (e.key === 'Escape') {
                          setIsEditingInflation(false);
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      className="w-11 bg-transparent text-right text-base sm:text-sm font-bold text-white tabular-nums outline-none"
                    />
                    <span className="ml-1 text-[11px] font-semibold text-slate-400">
                      %/rok
                    </span>
                  </div>
                </div>

                {includeInflation && (
                  <div className="pt-1">
                    <input
                      type="range"
                      min={0}
                      max={15}
                      step={0.1}
                      value={Math.min(annualInflationRate, 15)}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setAnnualInflationRate(v);
                        setInflationInputText(v.toFixed(1).replace('.', ','));
                      }}
                      className="janhajs-slider"
                      style={{
                        background: `linear-gradient(to right, #0075EB 0%, #0075EB ${inflationSliderPct}%, #252A38 ${inflationSliderPct}%, #252A38 100%)`,
                      }}
                    />
                    <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                      <span>0% inflacji</span>
                      <span>15% rocznie</span>
                    </div>
                    {annualInflationRate > 15 && (
                      <p className="mt-1 text-[11px] font-semibold text-rose-400">
                        Suwak wyje*ało
                      </p>
                    )}
                  </div>
                )}
              </div>

              <hr className="border-white/[0.06]" />

              {/* Tax on withdrawal toggle + editable rate */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={includeTax}
                    onClick={() => setIncludeTax((v) => !v)}
                    className="flex items-start gap-3 text-left cursor-pointer group"
                  >
                    <span
                      className={`mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                        includeTax ? 'bg-[#0075EB]' : 'bg-[#252A38]'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          includeTax ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-white group-hover:text-slate-100">
                        Podatek przy wypłacie
                      </span>
                      <span className="block text-xs text-slate-400 mt-0.5">
                        Zyski kapitałowe (np. Belki)
                      </span>
                    </span>
                  </button>

                  <div className="inline-flex shrink-0 items-center rounded-xl border border-white/10 bg-[#1B1F2B] px-2.5 py-1.5 focus-within:border-[#0075EB] focus-within:ring-2 focus-within:ring-[#0075EB]/25">
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label="Stawka podatku przy wypłacie"
                      value={
                        isEditingTax
                          ? taxInputText
                          : taxRate % 1 === 0
                          ? String(taxRate)
                          : taxRate.toFixed(1).replace('.', ',')
                      }
                      onFocus={() => {
                        setIsEditingTax(true);
                        setTaxInputText(
                          taxRate % 1 === 0
                            ? String(taxRate)
                            : taxRate.toFixed(1).replace('.', ',')
                        );
                      }}
                      onChange={(e) => setTaxInputText(e.target.value)}
                      onBlur={() => commitTaxText(taxInputText)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          commitTaxText(taxInputText);
                          (e.target as HTMLInputElement).blur();
                        } else if (e.key === 'Escape') {
                          setIsEditingTax(false);
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      className="w-11 bg-transparent text-right text-base sm:text-sm font-bold text-white tabular-nums outline-none"
                    />
                    <span className="ml-1 text-[11px] font-semibold text-slate-400">
                      %
                    </span>
                  </div>
                </div>

                {includeTax && (
                  <div className="pt-1">
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={Math.min(taxRate, 40)}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setTaxRate(v);
                        setTaxInputText(String(v));
                      }}
                      className="janhajs-slider"
                      style={{
                        background: `linear-gradient(to right, #0075EB 0%, #0075EB ${taxSliderPct}%, #252A38 ${taxSliderPct}%, #252A38 100%)`,
                      }}
                    />
                    <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                      <span>0% (IKE)</span>
                      <span>19% (Belka)</span>
                      <span>40%</span>
                    </div>
                    {taxRate > 40 && (
                      <p className="mt-1 text-[11px] font-semibold text-rose-400">
                        Suwak wyje*ało
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Right Panel: Results, Flea, Chart */}
          <section className="lg:col-span-7 flex flex-col rounded-3xl border border-white/[0.08] bg-[#14171F] shadow-2xl shadow-black/40 overflow-hidden">
            {/* Top summary + Flea */}
            <div className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Po {pluralYearsLocative(years)} będziesz mieć
                  </p>
                  <p className="mt-1.5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl tabular-nums">
                    {formatPLN(result.finalAmount)}
                  </p>
                  <div className="mt-2.5 space-y-1 text-xs text-slate-400">
                    <p>
                      Stopa zwrotu:{' '}
                      <span className="font-semibold text-slate-200">
                        {formatPercent(annualReturnRate)}
                      </span>{' '}
                      rocznie
                      {includeInflation && (
                        <span>
                          {' '}
                          · realnie{' '}
                          <strong
                            className={
                              result.effectiveAnnualRate < 0
                                ? 'text-rose-400'
                                : 'text-slate-200'
                            }
                          >
                            {formatPercent(result.effectiveAnnualRate)}
                          </strong>
                        </span>
                      )}
                    </p>
                    <p>
                      {includeInflation
                        ? `Z uwzględnieniem inflacji (${formatPercent(
                            annualInflationRate
                          )} rocznie)`
                        : 'Bez uwzględnienia inflacji'}
                      {includeTax && (
                        <span>
                          {' '}
                          · po podatku {formattedTaxRate}
                          {result.taxAmount > 0 && (
                            <span className="text-orange-400 font-medium">
                              {' '}
                              (-{formatPLN(result.taxAmount)})
                            </span>
                          )}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <FleaCard mood={result.fleaMood} />
              </div>

              {/* Contributions & Profit tiles */}
              <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/12 bg-[#1E2330] px-4 py-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#94A3B8]" />
                    Twoje wpłaty
                  </div>
                  <p className="mt-1.5 text-xl font-extrabold tracking-tight text-white tabular-nums">
                    {formatPLN(result.totalContributions)}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#0088FF]/25 bg-[#1A2438] px-4 py-4">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-200">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-xs ${
                          result.totalProfit < 0
                            ? 'bg-rose-500'
                            : 'bg-[#0088FF]'
                        }`}
                      />
                      {result.totalProfit < 0
                        ? 'Strata realna'
                        : includeTax
                        ? 'Zysk netto'
                        : 'Zysk'}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        result.profitPercent < 0
                          ? 'bg-rose-500/20 text-rose-300'
                          : result.profitPercent > 10
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {formatSignedPercent(result.profitPercent)}
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 text-xl font-extrabold tracking-tight tabular-nums ${
                      result.totalProfit < 0
                        ? 'text-rose-400'
                        : 'text-[#4FB3FF]'
                    }`}
                  >
                    {formatSignedPLN(result.totalProfit)}
                  </p>
                </div>
              </div>
            </div>

            {/* Chart fills remaining vertical height to match left column */}
            <div className="flex-1 border-t border-white/[0.06] p-6">
              <GrowthChart
                data={result.yearlyData}
                includeInflation={includeInflation}
                annualInflationRate={annualInflationRate}
                taxRate={taxRate}
              />
            </div>
          </section>
        </main>

        <footer className="mt-6 text-center text-xs text-slate-500">
          JanHajs · Symulacja ma charakter poglądowy i jak ci się nie podoba to
          zesraj się.
        </footer>
      </div>
    </div>
  );
}

export default App;
