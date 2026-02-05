/**
 * Keimai Theme System - Default Values
 *
 * Shared default values used across all themes.
 * These follow Material Design 3 specifications.
 */

import type {
  ThemeAnimation,
  ThemeSpacing,
  ThemeRadius,
  ThemeDimensions,
  ThemeTypography,
  ThemeModeFlags,
} from '@keimai/shared';

/**
 * Default animation tokens (MD3 motion standards)
 */
export const defaultAnimation: ThemeAnimation = {
  durationFast: '0.15s',
  durationNormal: '0.2s',
  durationSlow: '0.4s',
  easingBounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  easingSmooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
};

/**
 * Default spacing scale (4px base unit)
 */
export const defaultSpacing: ThemeSpacing = {
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '24px',
  xxl: '32px',
};

/**
 * Default border radius values
 */
export const defaultRadius: ThemeRadius = {
  none: '0',
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  xxl: '24px',
  full: '9999px',
  // Component-specific
  toggleContainer: '16px',
  toggleTrack: '12px',
  toggleSlider: '10px',
  toggleBtn: '8px',
  field: '4px',
  button: '20px',
};

/**
 * Retro theme radius overrides (chunky, pixelated feel)
 */
export const retroRadius: ThemeRadius = {
  ...defaultRadius,
  toggleContainer: '8px',
  toggleTrack: '4px',
  toggleSlider: '4px',
  toggleBtn: '4px',
  field: '4px',
  button: '4px',
};

/**
 * Default component dimensions (MD3 specifications)
 */
export const defaultDimensions: ThemeDimensions = {
  // Toggle
  toggleBtnSize: '44px',
  toggleGap: '12px',
  togglePadding: '4px',
  // Text Field
  fieldHeight: '56px',
  fieldPaddingX: '16px',
  fieldWidth: '240px',
  // Button
  btnHeight: '40px',
  btnFontSize: '14px',
  btnIconSize: '18px',
  // Icons
  iconSize: '18px',
  iconStrokeWidth: '1.75',
  // Border
  borderWidth: '1px',
};

/**
 * Default typography (Roboto family)
 */
export const defaultTypography: ThemeTypography = {
  fontPlain: "'Roboto', sans-serif",
  fontBrand: "'Roboto', sans-serif",
  fontMono: "'Roboto Mono', monospace",
};

/**
 * Retro theme typography (monospace)
 */
export const retroTypography: ThemeTypography = {
  fontPlain: "'Courier New', monospace",
  fontBrand: "'Courier New', monospace",
  fontMono: "'Courier New', monospace",
};

/**
 * Default mode flags (all effects disabled)
 */
export const defaultModeFlags: ThemeModeFlags = {
  useBackdropBlur: false,
  neuMode: false,
  neonMode: false,
  retroMode: false,
};

/**
 * Glass mode flags
 */
export const glassModeFlags: ThemeModeFlags = {
  ...defaultModeFlags,
  useBackdropBlur: true,
};

/**
 * Neumorphic mode flags
 */
export const neuModeFlags: ThemeModeFlags = {
  ...defaultModeFlags,
  neuMode: true,
};

/**
 * Neon mode flags (with glow effects)
 */
export const neonDarkModeFlags: ThemeModeFlags = {
  ...defaultModeFlags,
  neonMode: true,
  textGlow: '0 0 8px rgba(0, 255, 255, 0.5)',
  textGlowActive: '0 0 8px rgba(255, 0, 255, 0.5)',
};

/**
 * Retro mode flags
 */
export const retroModeFlags: ThemeModeFlags = {
  ...defaultModeFlags,
  retroMode: true,
};
