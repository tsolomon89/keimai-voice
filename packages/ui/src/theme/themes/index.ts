/**
 * Keimai Theme System - Theme Registry
 *
 * Exports all built-in themes and provides theme lookup utilities.
 */

import type { ThemeData, ThemeFamily, ThemeBrightness } from '@keimai/shared';

// Individual theme exports
export { solidDark } from './solid-dark';
export { solidLight } from './solid-light';
export { glassDark } from './glass-dark';
export { glassLight } from './glass-light';
export { neuDark } from './neu-dark';
export { neuLight } from './neu-light';
export { neonDark } from './neon-dark';
export { neonLight } from './neon-light';
export { retroDark } from './retro-dark';
export { retroLight } from './retro-light';
export { outlineDark } from './outline-dark';
export { outlineLight } from './outline-light';

// Import for registry
import { solidDark } from './solid-dark';
import { solidLight } from './solid-light';
import { glassDark } from './glass-dark';
import { glassLight } from './glass-light';
import { neuDark } from './neu-dark';
import { neuLight } from './neu-light';
import { neonDark } from './neon-dark';
import { neonLight } from './neon-light';
import { retroDark } from './retro-dark';
import { retroLight } from './retro-light';
import { outlineDark } from './outline-dark';
import { outlineLight } from './outline-light';

/**
 * All built-in themes in display order.
 */
export const builtInThemes: ThemeData[] = [
  solidDark,
  solidLight,
  glassDark,
  glassLight,
  neuDark,
  neuLight,
  neonDark,
  neonLight,
  retroDark,
  retroLight,
  outlineDark,
  outlineLight,
];

/**
 * Theme lookup map by ID.
 */
export const themeMap: Map<string, ThemeData> = new Map(
  builtInThemes.map(theme => [theme.id, theme])
);

/**
 * Get a theme by ID.
 */
export function getThemeById(id: string): ThemeData | undefined {
  return themeMap.get(id);
}

/**
 * Get themes by family.
 */
export function getThemesByFamily(family: ThemeFamily): ThemeData[] {
  return builtInThemes.filter(theme => theme.family === family);
}

/**
 * Get themes by brightness.
 */
export function getThemesByBrightness(brightness: ThemeBrightness): ThemeData[] {
  return builtInThemes.filter(theme => theme.brightness === brightness);
}

/**
 * Get dark themes only.
 */
export const darkThemes = builtInThemes.filter(t => t.brightness === 'dark');

/**
 * Get light themes only.
 */
export const lightThemes = builtInThemes.filter(t => t.brightness === 'light');

/**
 * Theme families with display info.
 */
export const themeFamilies: Array<{
  family: ThemeFamily;
  displayName: string;
  description: string;
}> = [
  {
    family: 'solid',
    displayName: 'Solid',
    description: 'Classic solid backgrounds with smooth gradients',
  },
  {
    family: 'glass',
    displayName: 'Glass',
    description: 'Glassmorphism with backdrop blur effects',
  },
  {
    family: 'neumorphic',
    displayName: 'Neumorphic',
    description: 'Soft shadows creating embossed/debossed effects',
  },
  {
    family: 'neon',
    displayName: 'Neon',
    description: 'Cyberpunk-style glowing neon effects',
  },
  {
    family: 'retro',
    displayName: 'Retro',
    description: 'Vintage 80s/90s chunky borders and monospace fonts',
  },
  {
    family: 'outline',
    displayName: 'Outline',
    description: 'Minimal, clean outline-based Material Design',
  },
];

/**
 * Default theme for each brightness level.
 */
export const defaultThemes = {
  dark: solidDark,
  light: solidLight,
};
