/**
 * Keimai Theme System - Type Definitions
 *
 * A comprehensive, Material Design 3 compliant theming system inspired by Flutter's ThemeData.
 * Provides type-safe theme tokens for colors, spacing, shadows, animation, and more.
 */

// ============================================================================
// Utility Types
// ============================================================================

/**
 * Deep partial type for theme customization overlays
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// ============================================================================
// Material Design 3 Color System
// ============================================================================

/**
 * Complete Material Design 3 color scheme with all semantic color roles.
 * Maps 1:1 with official MD3 color token specifications.
 *
 * @see https://m3.material.io/styles/color/the-color-system/key-colors-tones
 */
export interface MD3ColorScheme {
  // Primary tonal family
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;

  // Secondary tonal family
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;

  // Tertiary tonal family
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;

  // Error states
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;

  // Surface colors
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  surfaceDim: string;
  surfaceBright: string;

  // Surface container hierarchy (MD3 elevation replacement)
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;

  // Background (legacy compatibility, maps to surface in MD3)
  background: string;
  onBackground: string;

  // Outlines
  outline: string;
  outlineVariant: string;

  // Scrim & Shadow
  scrim: string;
  shadow: string;

  // Inverse colors (for snackbars, tooltips, etc.)
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
}

// ============================================================================
// Extended Theme Colors
// ============================================================================

/**
 * Extended color system for theme modes (glass, neumorphic, neon, retro).
 * These complement the MD3 color scheme with mode-specific colors.
 */
export interface ThemeModeColors {
  /** Primary background - can be solid color or gradient */
  bgPrimary: string;
  /** Surface/card background */
  bgSurface: string;
  /** Elevated/pressed element background */
  bgElevated: string;
  /** Input field background */
  bgInput: string;

  /** Primary text color */
  colorText: string;
  /** Muted/secondary text color */
  colorTextMuted: string;
  /** Border/divider color */
  colorBorder: string;

  /** Slider/toggle background */
  sliderBg: string;
  /** Optional slider border */
  sliderBorder?: string;
  /** Button background (can be gradient) */
  btnBg: string;
  /** Label background */
  labelBg: string;
}

// ============================================================================
// Shadow/Elevation System
// ============================================================================

/**
 * Shadow definitions for different UI elements.
 * Each theme family (solid, glass, neumorphic, neon, retro) has unique shadow styles.
 */
export interface ThemeShadows {
  /** Card and container shadows */
  container: string;
  /** Toggle track shadows (usually inset) */
  track: string;
  /** Active slider/toggle thumb shadows */
  slider: string;
  /** Button default shadows */
  button: string;
  /** Button hover shadows */
  buttonHover: string;
  /** Floating label shadows */
  label: string;
  /** Input field focus shadows */
  fieldFocus: string;
}

// ============================================================================
// Animation Tokens
// ============================================================================

/**
 * Animation duration and easing function tokens.
 * Based on Material Design motion principles.
 */
export interface ThemeAnimation {
  /** Fast transitions (0.15s) - micro-interactions */
  durationFast: string;
  /** Normal transitions (0.2s) - standard interactions */
  durationNormal: string;
  /** Slow transitions (0.4s) - emphasis, large elements */
  durationSlow: string;
  /** Bounce easing for playful animations */
  easingBounce: string;
  /** Smooth easing for standard transitions */
  easingSmooth: string;
}

// ============================================================================
// Spacing System
// ============================================================================

/**
 * Spacing scale using semantic names.
 * Based on 4px base unit (MD3 standard).
 */
export interface ThemeSpacing {
  /** 4px - Extra small */
  xs: string;
  /** 8px - Small */
  sm: string;
  /** 12px - Medium */
  md: string;
  /** 16px - Large */
  lg: string;
  /** 24px - Extra large */
  xl: string;
  /** 32px - 2x Extra large */
  xxl: string;
}

// ============================================================================
// Border Radius System
// ============================================================================

/**
 * Border radius tokens including both global and component-specific values.
 */
export interface ThemeRadius {
  // Global radius values
  none: string;
  /** 4px */
  sm: string;
  /** 8px */
  md: string;
  /** 12px */
  lg: string;
  /** 16px */
  xl: string;
  /** 24px */
  xxl: string;
  /** 9999px - Fully rounded */
  full: string;

  // Component-specific radius (can be overridden per theme)
  /** Toggle container radius */
  toggleContainer: string;
  /** Toggle track radius */
  toggleTrack: string;
  /** Toggle slider/thumb radius */
  toggleSlider: string;
  /** Toggle button radius */
  toggleBtn: string;
  /** Text field radius */
  field: string;
  /** Button radius */
  button: string;
}

// ============================================================================
// Component Dimensions
// ============================================================================

/**
 * Standard dimensions for UI components.
 * Based on Material Design 3 specifications.
 */
export interface ThemeDimensions {
  // Toggle/Switch
  /** Toggle button size (44px MD3 touch target) */
  toggleBtnSize: string;
  /** Gap between toggle buttons */
  toggleGap: string;
  /** Toggle container padding */
  togglePadding: string;

  // Text Field
  /** Text field height (56px MD3 standard) */
  fieldHeight: string;
  /** Text field horizontal padding */
  fieldPaddingX: string;
  /** Default text field width */
  fieldWidth: string;

  // Button
  /** Button height (40px MD3 standard) */
  btnHeight: string;
  /** Button font size */
  btnFontSize: string;
  /** Button icon size */
  btnIconSize: string;

  // Icons
  /** Default icon size */
  iconSize: string;
  /** Icon stroke width (for stroke-based icons) */
  iconStrokeWidth: string;

  // Border
  /** Default border width */
  borderWidth: string;
}

// ============================================================================
// Typography Tokens
// ============================================================================

/**
 * Font family tokens for different text styles.
 */
export interface ThemeTypography {
  /** Primary font for body text */
  fontPlain: string;
  /** Brand/heading font */
  fontBrand: string;
  /** Monospace font for code/data */
  fontMono: string;
}

// ============================================================================
// Theme Mode Flags
// ============================================================================

/**
 * Boolean flags that enable special theme behaviors.
 * These toggle visual effects specific to certain theme families.
 */
export interface ThemeModeFlags {
  /** Enable backdrop blur for glass morphism effects */
  useBackdropBlur: boolean;
  /** Enable neumorphic shadow styling */
  neuMode: boolean;
  /** Enable neon glow effects */
  neonMode: boolean;
  /** Enable retro/pixel styling */
  retroMode: boolean;

  /** Text glow shadow (neon themes) */
  textGlow?: string;
  /** Active state text glow */
  textGlowActive?: string;
}

// ============================================================================
// Theme Family Types
// ============================================================================

/**
 * Theme family identifier - determines the visual style category.
 */
export type ThemeFamily =
  | 'solid'
  | 'glass'
  | 'neumorphic'
  | 'neon'
  | 'retro'
  | 'outline'
  | 'custom';

/**
 * Theme brightness - light or dark mode.
 */
export type ThemeBrightness = 'light' | 'dark';

// ============================================================================
// Complete Theme Data
// ============================================================================

/**
 * Complete theme definition - the main theme object.
 * Inspired by Flutter's ThemeData, this contains all visual properties
 * needed to style the entire application.
 */
export interface ThemeData {
  // Metadata
  /** Unique theme identifier (e.g., 'solid-dark', 'neon-light') */
  id: string;
  /** Internal name for programmatic use */
  name: string;
  /** Display name shown to users */
  displayName: string;
  /** Light or dark mode */
  brightness: ThemeBrightness;
  /** Theme family/style category */
  family: ThemeFamily;

  // Core MD3 Colors
  /** Material Design 3 color scheme */
  colorScheme: MD3ColorScheme;

  // Extended colors for theme modes
  /** Additional colors for specific theme effects */
  modeColors: ThemeModeColors;

  // Visual properties
  /** Shadow definitions */
  shadows: ThemeShadows;
  /** Animation tokens */
  animation: ThemeAnimation;
  /** Spacing scale */
  spacing: ThemeSpacing;
  /** Border radius values */
  radius: ThemeRadius;
  /** Component dimensions */
  dimensions: ThemeDimensions;
  /** Font families */
  typography: ThemeTypography;
  /** Mode-specific behavior flags */
  modeFlags: ThemeModeFlags;

  // Extensibility
  /** Custom CSS properties for theme extensions */
  customProperties?: Record<string, string>;
}

// ============================================================================
// User Customization Types
// ============================================================================

/**
 * User customization overlay for a specific theme.
 * Contains partial overrides that are merged with the base theme.
 */
export interface ThemeCustomization {
  /** ID of the base theme being customized */
  themeId: string;
  /** Partial theme overrides */
  overrides: DeepPartial<ThemeData>;
  /** Timestamp of last modification */
  timestamp: number;
}

/**
 * User theme preferences - persisted settings.
 */
export interface ThemePreferences {
  /** Currently active theme ID */
  activeThemeId: string;
  /** List of user customizations */
  customizations: ThemeCustomization[];
  /** Whether to follow system light/dark preference */
  systemPreference: boolean;
  /** Default theme for light mode */
  defaultLightTheme: string;
  /** Default theme for dark mode */
  defaultDarkTheme: string;
}

// ============================================================================
// Theme State Types
// ============================================================================

/**
 * Complete theme state for the ThemeProvider context.
 */
export interface ThemeState {
  /** Currently active theme (with customizations applied) */
  activeTheme: ThemeData;
  /** User preferences */
  preferences: ThemePreferences;
  /** All available themes */
  availableThemes: ThemeData[];
  /** Loading state */
  isLoading: boolean;
  /** Error message if any */
  error: string | null;
}

/**
 * Theme actions available through the context.
 */
export interface ThemeActions {
  /** Switch to a different theme */
  setTheme: (themeId: string) => void;
  /** Apply customizations to a theme */
  customizeTheme: (themeId: string, overrides: DeepPartial<ThemeData>) => void;
  /** Reset customizations for a theme (or all if no ID provided) */
  resetCustomizations: (themeId?: string) => void;
  /** Register a new custom theme */
  registerTheme: (theme: ThemeData) => void;
  /** Export preferences as JSON */
  exportPreferences: () => string;
  /** Import preferences from JSON */
  importPreferences: (json: string) => boolean;
  /** Toggle system preference following */
  setSystemPreference: (enabled: boolean) => void;
}

// ============================================================================
// Theme Editor Types
// ============================================================================

/**
 * Theme editor section configuration.
 */
export interface ThemeEditorSection {
  id: string;
  title: string;
  icon: string;
  description: string;
}

/**
 * History entry for undo/redo in theme editor.
 */
export interface EditorHistoryEntry {
  timestamp: number;
  changes: DeepPartial<ThemeData>;
  description: string;
}
