// FutStar — Design System
// KIDS (8-12 anos): claro, vibrante, divertido
// PRO (13-17 anos): futurista premium 2027

export type ThemeMode = 'kids' | 'pro';

export interface ThemeColors {
  bgPrimary: string;
  bgCard: string;
  bgElevated: string;
  bgInput: string;
  bgOverlay: string;
  borderDefault: string;
  borderActive: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textDim: string;
  textInverse: string;
  accentGreen: string;
  accentBlue: string;
  accentOrange: string;
  accentRed: string;
  accentYellow: string;
  accentPurple: string;
  accentCyan: string;
  accentPink: string;
  phase1: string;
  phase2: string;
  phase3: string;
  phase4: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
  headerGradient: [string, string];
  cardGradient: [string, string];
  successGradient: [string, string];
}

export interface ThemeTypography {
  fontFamily: string;
  fontFamilyBold: string;
  sizes: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
    hero: number;
  };
}

export interface ThemeSpacing {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
}

export interface ThemeRadii {
  sm: number;
  md: number;
  lg: number;
  xl: number;
  full: number;
}

export interface Theme {
  mode: ThemeMode;
  colors: ThemeColors;
  typography: ThemeTypography;
  spacing: ThemeSpacing;
  radii: ThemeRadii;
  voiceTone: 'fun' | 'serious';
}

// ============================================================
// TEMA PRO — Deep Space Neural Football 2027
// ============================================================
const PRO_COLORS: ThemeColors = {
  bgPrimary: '#050810',
  bgCard: '#0B1628',
  bgElevated: '#0F1F35',
  bgInput: '#121E30',
  bgOverlay: 'rgba(5, 8, 16, 0.92)',

  borderDefault: 'rgba(0, 255, 135, 0.10)',
  borderActive: 'rgba(0, 255, 135, 0.32)',

  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.60)',
  textMuted: 'rgba(255, 255, 255, 0.38)',
  textDim: 'rgba(255, 255, 255, 0.20)',
  textInverse: '#050810',

  accentGreen: '#00FF87',
  accentBlue: '#4D9EFF',
  accentOrange: '#FF7043',
  accentRed: '#FF4566',
  accentYellow: '#FFD147',
  accentPurple: '#B47FFF',
  accentCyan: '#00E5FF',
  accentPink: '#FF4D9E',

  phase1: '#00FF87',
  phase2: '#4D9EFF',
  phase3: '#FF7043',
  phase4: '#FF4566',

  success: '#00FF87',
  warning: '#FFD147',
  error: '#FF4566',
  info: '#4D9EFF',

  tabBarBg: '#030710',
  tabBarBorder: 'rgba(0, 255, 135, 0.12)',
  tabActive: '#00FF87',
  tabInactive: 'rgba(255, 255, 255, 0.28)',

  headerGradient: ['#0A1628', '#050810'],
  cardGradient: ['#0F1D35', '#0A1222'],
  successGradient: ['#001A10', '#000D08'],
};

// ============================================================
// TEMA KIDS — Claro Vibrante
// ============================================================
const KIDS_COLORS: ThemeColors = {
  bgPrimary: '#F0F4FF',
  bgCard: '#FFFFFF',
  bgElevated: '#F8FAFF',
  bgInput: '#EEF2FF',
  bgOverlay: 'rgba(240, 244, 255, 0.92)',

  borderDefault: '#E2E8F0',
  borderActive: '#CBD5E1',

  textPrimary: '#1E293B',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  textDim: '#CBD5E1',
  textInverse: '#FFFFFF',

  accentGreen: '#00C853',
  accentBlue: '#2979FF',
  accentOrange: '#FF9100',
  accentRed: '#FF5252',
  accentYellow: '#FFD600',
  accentPurple: '#7C4DFF',
  accentCyan: '#00B0FF',
  accentPink: '#FF4081',

  phase1: '#00C853',
  phase2: '#2979FF',
  phase3: '#FF9100',
  phase4: '#FF5252',

  success: '#00C853',
  warning: '#FFD600',
  error: '#FF5252',
  info: '#2979FF',

  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E2E8F0',
  tabActive: '#00C853',
  tabInactive: '#94A3B8',

  headerGradient: ['#E8F5E9', '#E3F2FD'],
  cardGradient: ['#FFFFFF', '#F8FAFF'],
  successGradient: ['#E8F5E9', '#FFFFFF'],
};

// ============================================================
// Typography & Spacing
// ============================================================
const PRO_TYPOGRAPHY: ThemeTypography = {
  fontFamily: 'System',
  fontFamilyBold: 'System',
  sizes: { xs: 10, sm: 12, md: 14, lg: 17, xl: 22, xxl: 30, hero: 46 },
};

const KIDS_TYPOGRAPHY: ThemeTypography = {
  fontFamily: 'System',
  fontFamilyBold: 'System',
  sizes: { xs: 11, sm: 13, md: 15, lg: 18, xl: 24, xxl: 32, hero: 48 },
};

const SPACING: ThemeSpacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

const RADII: ThemeRadii = { sm: 10, md: 14, lg: 18, xl: 24, full: 50 };

// ============================================================
// Temas completos
// ============================================================
export const PRO_THEME: Theme = {
  mode: 'pro',
  colors: PRO_COLORS,
  typography: PRO_TYPOGRAPHY,
  spacing: SPACING,
  radii: RADII,
  voiceTone: 'serious',
};

export const KIDS_THEME: Theme = {
  mode: 'kids',
  colors: KIDS_COLORS,
  typography: KIDS_TYPOGRAPHY,
  spacing: SPACING,
  radii: RADII,
  voiceTone: 'fun',
};

export function getThemeByAge(age: number): Theme {
  return age <= 12 ? KIDS_THEME : PRO_THEME;
}

/**
 * Gera cor com opacidade a partir de hex OU rgba.
 * Exemplos:
 *   withOpacity('#00FF87', 0.2) → 'rgba(0, 255, 135, 0.2)'
 *   withOpacity('rgba(255,255,255,0.6)', 0.1) → 'rgba(255, 255, 255, 0.1)'
 */
export function withOpacity(color: string, opacity: number): string {
  if (color.startsWith('rgba(') || color.startsWith('rgb(')) {
    const parts = color.match(/[\d.]+/g);
    if (parts && parts.length >= 3) {
      return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${opacity})`;
    }
  }
  const clean = color.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
