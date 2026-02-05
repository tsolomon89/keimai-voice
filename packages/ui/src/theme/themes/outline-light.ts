/**
 * Outline Light Theme
 *
 * Light theme with minimal, clean outline-based styling (Material Design 3 variant).
 */

import type { ThemeData } from '@keimai/shared';
import {
  defaultAnimation,
  defaultSpacing,
  defaultRadius,
  defaultDimensions,
  defaultTypography,
  defaultModeFlags,
} from './defaults';

export const outlineLight: ThemeData = {
  id: 'outline-light',
  name: 'outline-light',
  displayName: 'Outline Light',
  brightness: 'light',
  family: 'outline',

  colorScheme: {
    primary: '#312e81',
    onPrimary: '#ffffff',
    primaryContainer: '#e0e7ff',
    onPrimaryContainer: '#1e1b4b',

    secondary: '#475569',
    onSecondary: '#ffffff',
    secondaryContainer: '#e2e8f0',
    onSecondaryContainer: '#1e293b',

    tertiary: '#0d9488',
    onTertiary: '#ffffff',
    tertiaryContainer: '#ccfbf1',
    onTertiaryContainer: '#134e4a',

    error: '#dc2626',
    onError: '#ffffff',
    errorContainer: '#fee2e2',
    onErrorContainer: '#7f1d1d',

    surface: '#fafafa',
    onSurface: '#1f2937',
    surfaceVariant: '#f4f4f5',
    onSurfaceVariant: '#71717a',
    surfaceDim: '#e4e4e7',
    surfaceBright: '#ffffff',

    surfaceContainerLowest: '#ffffff',
    surfaceContainerLow: '#fefefe',
    surfaceContainer: '#fafafa',
    surfaceContainerHigh: '#f4f4f5',
    surfaceContainerHighest: '#e4e4e7',

    background: '#fafafa',
    onBackground: '#1f2937',

    outline: 'rgba(0, 0, 0, 0.2)',
    outlineVariant: 'rgba(0, 0, 0, 0.1)',

    scrim: 'rgba(0, 0, 0, 0.3)',
    shadow: 'rgba(0, 0, 0, 0.1)',

    inverseSurface: '#1f2937',
    inverseOnSurface: '#fafafa',
    inversePrimary: '#a5b4fc',
  },

  modeColors: {
    bgPrimary: '#fafafa',
    bgSurface: '#fafafa',
    bgElevated: '#f4f4f5',
    bgInput: 'transparent',
    colorText: '#1f2937',
    colorTextMuted: 'rgba(0, 0, 0, 0.25)',
    colorBorder: 'rgba(0, 0, 0, 0.2)',
    sliderBg: '#ffffff',
    sliderBorder: '2px solid #312e81',
    btnBg: '#312e81',
    labelBg: '#fafafa',
  },

  shadows: {
    container: 'none',
    track: 'none',
    slider: '0 0 8px rgba(99, 102, 241, 0.2)',
    button: '0 0 8px rgba(99, 102, 241, 0.2)',
    buttonHover: '0 0 12px rgba(99, 102, 241, 0.3)',
    label: '0 0 8px rgba(99, 102, 241, 0.2), 0 0 0 1px rgba(99, 102, 241, 0.15)',
    fieldFocus: '0 0 0 1px #6366f1, 0 0 8px rgba(99, 102, 241, 0.15)',
  },

  animation: defaultAnimation,
  spacing: defaultSpacing,
  radius: defaultRadius,
  dimensions: {
    ...defaultDimensions,
    borderWidth: '1.5px',
  },
  typography: defaultTypography,
  modeFlags: defaultModeFlags,
};
