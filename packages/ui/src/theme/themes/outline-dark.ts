/**
 * Outline Dark Theme
 *
 * Dark theme with minimal, clean outline-based styling (Material Design 3 variant).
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

export const outlineDark: ThemeData = {
  id: 'outline-dark',
  name: 'outline-dark',
  displayName: 'Outline Dark',
  brightness: 'dark',
  family: 'outline',

  colorScheme: {
    primary: '#a5b4fc',
    onPrimary: '#1e1b4b',
    primaryContainer: '#312e81',
    onPrimaryContainer: '#e0e7ff',

    secondary: '#94a3b8',
    onSecondary: '#1e293b',
    secondaryContainer: '#334155',
    onSecondaryContainer: '#e2e8f0',

    tertiary: '#2ea134',
    onTertiary: 'rgb(223, 217, 232)',
    tertiaryContainer: '#14532d',
    onTertiaryContainer: '#bbf7d0',

    error: '#f87171',
    onError: '#7f1d1d',
    errorContainer: '#450a0a',
    onErrorContainer: '#fecaca',

    surface: '#121212',
    onSurface: '#ffffff',
    surfaceVariant: '#1e1e1e',
    onSurfaceVariant: 'rgba(255, 255, 255, 0.7)',
    surfaceDim: '#0a0a0a',
    surfaceBright: '#262626',

    surfaceContainerLowest: '#0a0a0a',
    surfaceContainerLow: '#0f0f0f',
    surfaceContainer: '#121212',
    surfaceContainerHigh: '#1a1a1a',
    surfaceContainerHighest: '#1e1e1e',

    background: '#121212',
    onBackground: '#ffffff',

    outline: 'rgba(255, 255, 255, 0.3)',
    outlineVariant: 'rgba(255, 255, 255, 0.15)',

    scrim: '#000000',
    shadow: 'rgba(0, 0, 0, 0.5)',

    inverseSurface: '#ffffff',
    inverseOnSurface: '#121212',
    inversePrimary: '#4f46e5',
  },

  modeColors: {
    bgPrimary: '#121212',
    bgSurface: '#121212',
    bgElevated: '#1e1e1e',
    bgInput: 'transparent',
    colorText: '#ffffff',
    colorTextMuted: 'rgba(255, 255, 255, 0.3)',
    colorBorder: 'rgba(255, 255, 255, 0.3)',
    sliderBg: '#1e1b4b',
    sliderBorder: '2px solid #a5b4fc',
    btnBg: '#a5b4fc',
    labelBg: '#121212',
  },

  shadows: {
    container: 'none',
    track: 'none',
    slider: '0 0 12px rgba(99, 102, 241, 0.3)',
    button: '0 0 12px rgba(99, 102, 241, 0.3)',
    buttonHover: '0 0 20px rgba(99, 102, 241, 0.5)',
    label: '0 0 12px rgba(99, 102, 241, 0.3), 0 0 0 1px rgba(99, 102, 241, 0.2)',
    fieldFocus: '0 0 0 1px #6366f1, 0 0 12px rgba(99, 102, 241, 0.2)',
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
