export function formatPLN(value: number): string {
  const rounded = Math.round(value);
  return `${rounded.toLocaleString('pl-PL')} zł`;
}

export function formatSignedPLN(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toLocaleString('pl-PL')} zł`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals).replace('.', ',')}%`;
}

export function formatSignedPercent(value: number, decimals = 1): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals).replace('.', ',')}%`;
}

export function formatShortPLN(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const mln = abs / 1_000_000;
    const str = mln >= 10 ? mln.toFixed(0) : mln.toFixed(1).replace('.', ',');
    return `${sign}${str.replace(/,0$/, '')} mln zł`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000).toLocaleString('pl-PL')} tys. zł`;
  }
  return `${sign}${Math.round(abs)} zł`;
}

export function formatAxisLabel(value: number): string {
  if (value === 0) return '0';
  if (value >= 1_000_000) {
    const mln = value / 1_000_000;
    const str = mln.toFixed(1).replace('.', ',').replace(/,0$/, '');
    return `${str} mln`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000).toLocaleString('pl-PL')} tys.`;
  }
  return `${Math.round(value)}`;
}

export function pluralYears(years: number): string {
  if (years === 1) return 'rok';
  const mod10 = years % 10;
  const mod100 = years % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return 'lata';
  }
  return 'lat';
}

export function pluralYearsLocative(years: number): string {
  return years === 1 ? '1 ROKU' : `${years} LATACH`;
}

export function formatDurationLocative(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  const yearPart =
    years === 0 ? '' : years === 1 ? '1 roku' : `${years} latach`;
  const monthPart =
    months === 0 ? '' : months === 1 ? '1 miesiącu' : `${months} miesiącach`;

  if (yearPart && monthPart) return `${yearPart} i ${monthPart}`;
  if (yearPart) return yearPart;
  if (monthPart) return monthPart;
  return '0 miesiącach';
}
