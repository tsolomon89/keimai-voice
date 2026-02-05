/**
 * Keimai Theme System - Zod Validation Schemas
 *
 * Runtime validation schemas for theme data structures.
 * Used for import/export validation and storage integrity.
 */

import { z } from 'zod';

// ============================================================================
// Color Schemas
// ============================================================================

/**
 * CSS color value (hex, rgb, rgba, hsl, etc.)
 */
const CSSColorSchema = z.string().min(1);

/**
 * CSS value that can be a color, gradient, or transparent
 */
const CSSBackgroundSchema = z.string().min(1);

/**
 * Material Design 3 Color Scheme
 */
export const MD3ColorSchemeSchema = z.object({
  // Primary
  primary: CSSColorSchema,
  onPrimary: CSSColorSchema,
  primaryContainer: CSSColorSchema,
  onPrimaryContainer: CSSColorSchema,

  // Secondary
  secondary: CSSColorSchema,
  onSecondary: CSSColorSchema,
  secondaryContainer: CSSColorSchema,
  onSecondaryContainer: CSSColorSchema,

  // Tertiary
  tertiary: CSSColorSchema,
  onTertiary: CSSColorSchema,
  tertiaryContainer: CSSColorSchema,
  onTertiaryContainer: CSSColorSchema,

  // Error
  error: CSSColorSchema,
  onError: CSSColorSchema,
  errorContainer: CSSColorSchema,
  onErrorContainer: CSSColorSchema,

  // Surface
  surface: CSSColorSchema,
  onSurface: CSSColorSchema,
  surfaceVariant: CSSColorSchema,
  onSurfaceVariant: CSSColorSchema,
  surfaceDim: CSSColorSchema,
  surfaceBright: CSSColorSchema,

  // Surface Container
  surfaceContainerLowest: CSSColorSchema,
  surfaceContainerLow: CSSColorSchema,
  surfaceContainer: CSSColorSchema,
  surfaceContainerHigh: CSSColorSchema,
  surfaceContainerHighest: CSSColorSchema,

  // Background
  background: CSSColorSchema,
  onBackground: CSSColorSchema,

  // Outline
  outline: CSSColorSchema,
  outlineVariant: CSSColorSchema,

  // Scrim & Shadow
  scrim: CSSColorSchema,
  shadow: CSSColorSchema,

  // Inverse
  inverseSurface: CSSColorSchema,
  inverseOnSurface: CSSColorSchema,
  inversePrimary: CSSColorSchema,
});

// ============================================================================
// Component Schemas
// ============================================================================

export const ThemeModeColorsSchema = z.object({
  bgPrimary: CSSBackgroundSchema,
  bgSurface: CSSBackgroundSchema,
  bgElevated: CSSBackgroundSchema,
  bgInput: CSSBackgroundSchema,
  colorText: CSSColorSchema,
  colorTextMuted: CSSColorSchema,
  colorBorder: CSSColorSchema,
  sliderBg: CSSBackgroundSchema,
  sliderBorder: z.string().optional(),
  btnBg: CSSBackgroundSchema,
  labelBg: CSSBackgroundSchema,
});

export const ThemeShadowsSchema = z.object({
  container: z.string(),
  track: z.string(),
  slider: z.string(),
  button: z.string(),
  buttonHover: z.string(),
  label: z.string(),
  fieldFocus: z.string(),
});

export const ThemeAnimationSchema = z.object({
  durationFast: z.string(),
  durationNormal: z.string(),
  durationSlow: z.string(),
  easingBounce: z.string(),
  easingSmooth: z.string(),
});

export const ThemeSpacingSchema = z.object({
  xs: z.string(),
  sm: z.string(),
  md: z.string(),
  lg: z.string(),
  xl: z.string(),
  xxl: z.string(),
});

export const ThemeRadiusSchema = z.object({
  none: z.string(),
  sm: z.string(),
  md: z.string(),
  lg: z.string(),
  xl: z.string(),
  xxl: z.string(),
  full: z.string(),
  toggleContainer: z.string(),
  toggleTrack: z.string(),
  toggleSlider: z.string(),
  toggleBtn: z.string(),
  field: z.string(),
  button: z.string(),
});

export const ThemeDimensionsSchema = z.object({
  toggleBtnSize: z.string(),
  toggleGap: z.string(),
  togglePadding: z.string(),
  fieldHeight: z.string(),
  fieldPaddingX: z.string(),
  fieldWidth: z.string(),
  btnHeight: z.string(),
  btnFontSize: z.string(),
  btnIconSize: z.string(),
  iconSize: z.string(),
  iconStrokeWidth: z.string(),
  borderWidth: z.string(),
});

export const ThemeTypographySchema = z.object({
  fontPlain: z.string(),
  fontBrand: z.string(),
  fontMono: z.string(),
});

export const ThemeModeFlagsSchema = z.object({
  useBackdropBlur: z.boolean(),
  neuMode: z.boolean(),
  neonMode: z.boolean(),
  retroMode: z.boolean(),
  textGlow: z.string().optional(),
  textGlowActive: z.string().optional(),
});

// ============================================================================
// Theme Family & Brightness
// ============================================================================

export const ThemeFamilySchema = z.enum([
  'solid',
  'glass',
  'neumorphic',
  'neon',
  'retro',
  'outline',
  'custom',
]);

export const ThemeBrightnessSchema = z.enum(['light', 'dark']);

// ============================================================================
// Complete Theme Schema
// ============================================================================

export const ThemeDataSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  displayName: z.string().min(1),
  brightness: ThemeBrightnessSchema,
  family: ThemeFamilySchema,
  colorScheme: MD3ColorSchemeSchema,
  modeColors: ThemeModeColorsSchema,
  shadows: ThemeShadowsSchema,
  animation: ThemeAnimationSchema,
  spacing: ThemeSpacingSchema,
  radius: ThemeRadiusSchema,
  dimensions: ThemeDimensionsSchema,
  typography: ThemeTypographySchema,
  modeFlags: ThemeModeFlagsSchema,
  customProperties: z.record(z.string(), z.string()).optional(),
});

// ============================================================================
// User Preferences Schemas
// ============================================================================

/**
 * Partial theme data for customization overlays.
 * Uses passthrough to allow any partial structure.
 */
export const ThemeCustomizationOverridesSchema = z.record(z.string(), z.any());

export const ThemeCustomizationSchema = z.object({
  themeId: z.string().min(1),
  overrides: ThemeCustomizationOverridesSchema,
  timestamp: z.number().positive(),
});

export const ThemePreferencesSchema = z.object({
  activeThemeId: z.string().min(1),
  customizations: z.array(ThemeCustomizationSchema),
  systemPreference: z.boolean(),
  defaultLightTheme: z.string().min(1),
  defaultDarkTheme: z.string().min(1),
});

// ============================================================================
// Storage Schema (with version for migrations)
// ============================================================================

export const ThemeStorageSchema = z.object({
  version: z.number().int().positive(),
  data: ThemePreferencesSchema,
});

// ============================================================================
// Type Exports (inferred from schemas)
// ============================================================================

export type MD3ColorSchemeValidated = z.infer<typeof MD3ColorSchemeSchema>;
export type ThemeDataValidated = z.infer<typeof ThemeDataSchema>;
export type ThemePreferencesValidated = z.infer<typeof ThemePreferencesSchema>;
export type ThemeCustomizationValidated = z.infer<typeof ThemeCustomizationSchema>;
export type ThemeStorageValidated = z.infer<typeof ThemeStorageSchema>;

// ============================================================================
// Validation Helpers
// ============================================================================

/**
 * Validate theme data structure
 */
export function validateThemeData(data: unknown): ThemeDataValidated | null {
  const result = ThemeDataSchema.safeParse(data);
  return result.success ? result.data : null;
}

/**
 * Validate theme preferences structure
 */
export function validateThemePreferences(data: unknown): ThemePreferencesValidated | null {
  const result = ThemePreferencesSchema.safeParse(data);
  return result.success ? result.data : null;
}

/**
 * Validate storage format (with version)
 */
export function validateThemeStorage(data: unknown): ThemeStorageValidated | null {
  const result = ThemeStorageSchema.safeParse(data);
  return result.success ? result.data : null;
}
