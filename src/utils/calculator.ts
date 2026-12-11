export interface CalculatorInput {
  monthlyDeposit: number;
  initialCapital: number;
  years: number;
  annualReturnRate: number; // percentage, e.g. 8.0
  includeInflation: boolean;
  annualInflationRate: number; // percentage, e.g. 2.5
  includeTax: boolean;
  taxRate: number; // percentage, e.g. 19
}

export interface YearlyPoint {
  year: number;
  contributions: number;
  profit: number; // net profit in the final year when tax is enabled
  total: number; // net total in the final year when tax is enabled
  inflationEaten: number; // positive PLN amount eaten by inflation by this year
  taxAmount: number; // non-zero only in the final year when includeTax is true and profit > 0
}

export type FleaMood = 'happy' | 'moderate' | 'angry';

export interface MillionPath {
  alreadyReached: boolean;
  requiredMonthlyDeposit: number;
  monthlyDifference: number; // required - current
  monthsToMillion: number | null; // null if unreachable within 100 years
}

export interface CalculatorResult {
  finalAmount: number;
  totalContributions: number;
  totalProfit: number;
  taxAmount: number;
  profitPercent: number;
  effectiveAnnualRate: number; // percentage (real if inflation enabled, else nominal)
  fleaMood: FleaMood;
  yearlyData: YearlyPoint[];
  millionPath: MillionPath;
}

const MILLION = 1_000_000;
const MAX_SIMULATION_MONTHS = 1200; // 100 years

export function calculateSavings(input: CalculatorInput): CalculatorResult {
  const {
    monthlyDeposit,
    initialCapital,
    years,
    annualReturnRate,
    includeInflation,
    annualInflationRate,
    includeTax,
    taxRate,
  } = input;

  const nominalDecimal = annualReturnRate / 100;
  const inflationDecimal = annualInflationRate / 100;
  const taxDecimal = includeTax ? Math.min(Math.max(taxRate, 0), 100) / 100 : 0;

  // Fisher equation for real annual return when inflation is enabled
  const effectiveAnnualDecimal = includeInflation
    ? (1 + nominalDecimal) / (1 + inflationDecimal) - 1
    : nominalDecimal;

  const effectiveAnnualRate = effectiveAnnualDecimal * 100;

  // Effective monthly rate: (1 + r_annual)^(1/12) - 1
  const monthlyRate = Math.pow(1 + effectiveAnnualDecimal, 1 / 12) - 1;
  const nominalMonthlyRate = Math.pow(1 + nominalDecimal, 1 / 12) - 1;
  const realAnnualDecimal = (1 + nominalDecimal) / (1 + inflationDecimal) - 1;
  const realMonthlyRate = Math.pow(1 + realAnnualDecimal, 1 / 12) - 1;

  const yearlyData: YearlyPoint[] = [];
  let balance = initialCapital;
  let nominalBalance = initialCapital;
  let realBalance = initialCapital;
  let contributions = initialCapital;

  for (let year = 1; year <= years; year++) {
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + monthlyRate) + monthlyDeposit;
      nominalBalance = nominalBalance * (1 + nominalMonthlyRate) + monthlyDeposit;
      realBalance = realBalance * (1 + realMonthlyRate) + monthlyDeposit;
      contributions += monthlyDeposit;
    }

    const roundedTotalPreTax = Math.round(balance);
    const roundedContributions = Math.round(contributions);
    const roundedProfitPreTax = roundedTotalPreTax - roundedContributions;
    const inflationEaten = Math.max(0, Math.round(nominalBalance - realBalance));

    const isFinalYear = year === years;
    const taxAmount =
      isFinalYear && taxDecimal > 0 && roundedProfitPreTax > 0
        ? Math.round(roundedProfitPreTax * taxDecimal)
        : 0;

    const roundedTotal = roundedTotalPreTax - taxAmount;
    const roundedProfit = roundedProfitPreTax - taxAmount;

    yearlyData.push({
      year,
      contributions: roundedContributions,
      profit: roundedProfit,
      total: roundedTotal,
      inflationEaten,
      taxAmount,
    });
  }

  const lastPoint = yearlyData[yearlyData.length - 1] ?? {
    year: 0,
    contributions: Math.round(initialCapital),
    profit: 0,
    total: Math.round(initialCapital),
    inflationEaten: 0,
    taxAmount: 0,
  };

  const finalAmount = lastPoint.total;
  const totalContributions = lastPoint.contributions;
  const totalProfit = lastPoint.profit;
  const taxAmount = lastPoint.taxAmount;

  const profitPercent =
    totalContributions > 0 ? (totalProfit / totalContributions) * 100 : 0;

  let fleaMood: FleaMood;
  if (profitPercent > 10) {
    fleaMood = 'happy';
  } else if (profitPercent >= 0) {
    fleaMood = 'moderate';
  } else {
    fleaMood = 'angry';
  }

  // Droga do miliona (net of withdrawal tax when includeTax is enabled)
  const totalMonths = years * 12;
  const growthFactor = Math.pow(1 + monthlyRate, totalMonths);
  const annuityFactor =
    Math.abs(monthlyRate) < 1e-9
      ? totalMonths
      : (growthFactor - 1) / monthlyRate;

  // Apply tax formula only when rate yields positive profit (growthFactor > 1)
  const effectiveTax = monthlyRate > 0 ? taxDecimal : 0;
  const netInitialFV =
    initialCapital * ((1 - effectiveTax) * growthFactor + effectiveTax);
  const remainingNeeded = MILLION - netInitialFV;

  let requiredMonthlyDeposit = 0;
  if (remainingNeeded > 0) {
    const netAnnuityFactor =
      (1 - effectiveTax) * annuityFactor + effectiveTax * totalMonths;
    requiredMonthlyDeposit =
      netAnnuityFactor > 0 ? Math.ceil(remainingNeeded / netAnnuityFactor) : 0;
  }

  // Simulate months to reach 1 mln PLN (net after withdrawal tax) at current pace
  let monthsToMillion: number | null = null;
  if (initialCapital >= MILLION) {
    monthsToMillion = 0;
  } else if (monthlyDeposit > 0 || (initialCapital > 0 && monthlyRate > 0)) {
    let simBalance = initialCapital;
    let simContributions = initialCapital;
    for (let m = 1; m <= MAX_SIMULATION_MONTHS; m++) {
      simBalance = simBalance * (1 + monthlyRate) + monthlyDeposit;
      simContributions += monthlyDeposit;
      const simProfit = Math.max(0, simBalance - simContributions);
      const simNetBalance = simBalance - simProfit * taxDecimal;
      if (simNetBalance >= MILLION) {
        monthsToMillion = m;
        break;
      }
      if (monthlyRate <= 0 && monthlyDeposit === 0) {
        break;
      }
    }
  }

  const millionPath: MillionPath = {
    alreadyReached: finalAmount >= MILLION,
    requiredMonthlyDeposit,
    monthlyDifference: Math.max(0, requiredMonthlyDeposit - monthlyDeposit),
    monthsToMillion,
  };

  return {
    finalAmount,
    totalContributions,
    totalProfit,
    taxAmount,
    profitPercent,
    effectiveAnnualRate,
    fleaMood,
    yearlyData,
    millionPath,
  };
}
