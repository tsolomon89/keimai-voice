/**
 * Keimai Theme System - CSS Variable Utilities
 *
 * Converts ThemeData to CSS custom properties and applies them to the DOM.
 * Handles the bridge between React theme state and CSS styling.
 */

import type { ThemeData, DeepPartial } from '@keimai/shared';

/**
 * Convert camelCase to kebab-case for CSS property names.
 */
function camelToKebab(str: string): string {
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

/**
 * Generate all CSS custom properties from a ThemeData object.
 */
export function generateCSSVariables(theme: ThemeData): Record<string, string> {
  const vars: Record<string, string> = {};

  // MD3 Color Scheme
  Object.entries(theme.colorScheme).forEach(([key, value]) => {
    const cssKey = `--color-${camelToKebab(key)}`;
    vars[cssKey] = value;
  });

  // Mode Colors
  Object.entries(theme.modeColors).forEach(([key, value]) => {
    if (value !== undefined) {
      vars[`--${camelToKebab(key)}`] = value;
    }
  });

  // Shadows
  Object.entries(theme.shadows).forEach(([key, value]) => {
    vars[`--shadow-${camelToKebab(key)}`] = value;
  });

  // Animation
  vars['--duration-fast'] = theme.animation.durationFast;
  vars['--duration-normal'] = theme.animation.durationNormal;
  vars['--duration-slow'] = theme.animation.durationSlow;
  vars['--easing-bounce'] = theme.animation.easingBounce;
  vars['--easing-smooth'] = theme.animation.easingSmooth;

  // Spacing
  Object.entries(theme.spacing).forEach(([key, value]) => {
    vars[`--spacing-${key}`] = value;
  });

  // Radius - Global
  vars['--radius-none'] = theme.radius.none;
  vars['--radius-sm'] = theme.radius.sm;
  vars['--radius-md'] = theme.radius.md;
  vars['--radius-lg'] = theme.radius.lg;
  vars['--radius-xl'] = theme.radius.xl;
  vars['--radius-xxl'] = theme.radius.xxl;
  vars['--radius-full'] = theme.radius.full;

  // Radius - Component specific
  vars['--toggle-container-radius'] = theme.radius.toggleContainer;
  vars['--toggle-track-radius'] = theme.radius.toggleTrack;
  vars['--toggle-slider-radius'] = theme.radius.toggleSlider;
  vars['--toggle-btn-radius'] = theme.radius.toggleBtn;
  vars['--field-radius'] = theme.radius.field;
  vars['--btn-radius'] = theme.radius.button;

  // Dimensions
  vars['--toggle-btn-size'] = theme.dimensions.toggleBtnSize;
  vars['--toggle-gap'] = theme.dimensions.toggleGap;
  vars['--toggle-padding'] = theme.dimensions.togglePadding;
  vars['--field-height'] = theme.dimensions.fieldHeight;
  vars['--field-padding-x'] = theme.dimensions.fieldPaddingX;
  vars['--field-width'] = theme.dimensions.fieldWidth;
  vars['--btn-height'] = theme.dimensions.btnHeight;
  vars['--btn-font-size'] = theme.dimensions.btnFontSize;
  vars['--btn-icon-size'] = theme.dimensions.btnIconSize;
  vars['--icon-size'] = theme.dimensions.iconSize;
  vars['--icon-stroke-width'] = theme.dimensions.iconStrokeWidth;
  vars['--border-width'] = theme.dimensions.borderWidth;

  // Typography
  vars['--font-plain'] = theme.typography.fontPlain;
  vars['--font-brand'] = theme.typography.fontBrand;
  vars['--font-mono'] = theme.typography.fontMono;

  // Mode Flags (as string values for CSS)
  vars['--use-backdrop-blur'] = theme.modeFlags.useBackdropBlur ? 'true' : 'false';
  vars['--neu-mode'] = theme.modeFlags.neuMode ? 'true' : 'false';
  vars['--neon-mode'] = theme.modeFlags.neonMode ? 'true' : 'false';
  vars['--retro-mode'] = theme.modeFlags.retroMode ? 'true' : 'false';

  // Optional text glow effects
  if (theme.modeFlags.textGlow) {
    vars['--text-glow'] = theme.modeFlags.textGlow;
  }
  if (theme.modeFlags.textGlowActive) {
    vars['--text-glow-active'] = theme.modeFlags.textGlowActive;
  }

  // Custom properties (for extensibility)
  if (theme.customProperties) {
    Object.entries(theme.customProperties).forEach(([key, value]) => {
      const cssKey = key.startsWith('--') ? key : `--${key}`;
      vars[cssKey] = value;
    });
  }

  return vars;
}

/**
 * Apply theme CSS variables to the document root element.
 */
export function applyThemeToCSSVariables(theme: ThemeData): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const vars = generateCSSVariables(theme);

  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
}

/**
 * Apply theme data attributes to the document.
 * Used for CSS selectors like [data-theme*="neon"].
 */
export function applyThemeAttributes(theme: ThemeData): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;

  // Set data attributes for CSS selectors
  root.setAttribute('data-theme', theme.id);
  root.setAttribute('data-brightness', theme.brightness);
  root.setAttribute('data-theme-family', theme.family);
}

/**
 * Deep merge a base theme with partial overrides.
 */
export function mergeThemeWithOverrides(
  base: ThemeData,
  overrides: DeepPartial<ThemeData>
): ThemeData {
  return deepMerge(base, overrides) as ThemeData;
}

/**
 * Deep merge utility function.
 */
function deepMerge<T extends object>(target: T, source: DeepPartial<T>): T {
  const result = { ...target };

  for (const key in source) {
    const sourceValue = source[key as keyof typeof source];
    const targetValue = target[key as keyof T];

    if (
      sourceValue !== undefined &&
      typeof sourceValue === 'object' &&
      sourceValue !== null &&
      !Array.isArray(sourceValue) &&
      typeof targetValue === 'object' &&
      targetValue !== null &&
      !Array.isArray(targetValue)
    ) {
      // Recursively merge objects
      (result as Record<string, unknown>)[key] = deepMerge(
        targetValue as object,
        sourceValue as DeepPartial<object>
      );
    } else if (sourceValue !== undefined) {
      // Override with source value
      (result as Record<string, unknown>)[key] = sourceValue;
    }
  }

  return result;
}

/**
 * Remove all theme CSS variables from the document root.
 * Useful for cleanup or resetting to CSS defaults.
 */
export function clearThemeCSSVariables(): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const style = root.style;

  // Get all custom properties that start with --
  for (let i = style.length - 1; i >= 0; i--) {
    const prop = style[i];
    if (prop?.startsWith('--')) {
      root.style.removeProperty(prop);
    }
  }

  // Clear data attributes
  root.removeAttribute('data-theme');
  root.removeAttribute('data-brightness');
  root.removeAttribute('data-theme-family');
}

/**
 * Get the current value of a CSS custom property.
 */
export function getCSSVariable(name: string): string {
  if (typeof document === 'undefined') return '';

  const root = document.documentElement;
  return getComputedStyle(root).getPropertyValue(name).trim();
}

/**
 * Set a single CSS custom property.
 */
export function setCSSVariable(name: string, value: string): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const cssName = name.startsWith('--') ? name : `--${name}`;
  root.style.setProperty(cssName, value);
}
