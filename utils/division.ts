// utils/division.ts — Sistema de Divisões CBF

import { differenceInYears } from 'date-fns';

export function calculateDivision(birthDate: string): string {
  const age = differenceInYears(new Date(), new Date(birthDate));
  if (age <= 7)  return 'Sub-7';
  if (age <= 9)  return 'Sub-9';
  if (age <= 11) return 'Sub-11';
  if (age <= 13) return 'Sub-13';
  if (age <= 15) return 'Sub-15';
  if (age <= 17) return 'Sub-17';
  if (age <= 20) return 'Sub-20';
  return 'Sênior';
}

export const DIVISION_COLORS: Record<string, string> = {
  'Sub-7':  '#60B4FF',
  'Sub-9':  '#5ECFFF',
  'Sub-11': '#00C9A7',
  'Sub-13': '#00FF87',
  'Sub-15': '#7CFF6B',
  'Sub-17': '#F59E0B',
  'Sub-20': '#FF9340',
  'Sênior': '#FFD700',
};

