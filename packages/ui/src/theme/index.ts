/**
 * Keimai Theme System - UI Package Exports
 *
 * Complete theming system for React applications.
 */

// Context and hooks
export {
  ThemeProvider,
  useTheme,
  useThemeActions,
  useThemeState,
  useThemeSelector,
  useThemeColor,
  useThemeBrightness,
  useIsDarkMode,
} from './ThemeContext';

// HOC and render prop utilities
export {
  withTheme,
  ThemeBuilder,
  BrightnessBuilder,
  ThemeFamilyBuilder,
  ThemeModeEffect,
  ThemeClassBuilder,
  type WithThemeProps,
} from './themed';

// Storage utilities
export {
  themeStorage,
  getDefaultPreferences,
  getSystemPreference,
  subscribeToSystemPreference,
  DEFAULT_STORAGE_KEY,
} from './storage';

// CSS variable utilities
export {
  generateCSSVariables,
  applyThemeToCSSVariables,
  applyThemeAttributes,
  mergeThemeWithOverrides,
  clearThemeCSSVariables,
  getCSSVariable,
  setCSSVariable,
} from './utils';

// Theme definitions
export {
  builtInThemes,
  themeMap,
  getThemeById,
  getThemesByFamily,
  getThemesByBrightness,
  darkThemes,
  lightThemes,
  themeFamilies,
  defaultThemes,
  // Individual themes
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
} from './themes';

// Theme editor components
export {
  ThemeEditor,
  ThemePicker,
  ThemeFamilyTabs,
  BrightnessToggle,
  ColorPicker,
  ColorPickerGroup,
} from './editor';
