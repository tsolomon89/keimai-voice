/**
 * Neumorphic Light Theme
 *
 * Light theme with soft shadows creating embossed/debossed effects.
 */

import type { ThemeData } from '@keimai/shared';
import {
  defaultAnimation,
  defaultSpacing,
  defaultRadius,
  defaultDimensions,
  defaultTypography,
  neuModeFlags,
} from './defaults';

export const neuLight: ThemeData = {
  id: 'neu-light',
  name: 'neu-light',
  displayName: 'Neumorphic Light',
  brightness: 'light',
  family: 'neumorphic',

  colorScheme: {
    primary: '#4c1d95',
    onPrimary: '#ffffff',
    primaryContainer: '#ddd6fe',
    onPrimaryContainer: '#2e1065',

    secondary: '#6d28d9',
    onSecondary: '#ffffff',
    secondaryContainer: '#ede9fe',
    onSecondaryContainer: '#3b0764',

    tertiary: '#0d9488',
    onTertiary: '#ffffff',
    tertiaryContainer: '#ccfbf1',
    onTertiaryContainer: '#134e4a',

    error: '#dc2626',
    onError: '#ffffff',
    errorContainer: '#fee2e2',
    onErrorContainer: '#7f1d1d',

    surface: '#e0e5ec',
    onSurface: '#333333',
    surfaceVariant: '#d0d5dc',
    onSurfaceVariant: '#5a5a6a',
    surfaceDim: '#d5dae1',
    surfaceBright: '#ebeef3',

    surfaceContainerLowest: '#ffffff',
    surfaceContainerLow: '#ebeef3',
    surfaceContainer: '#e0e5ec',
    surfaceContainerHigh: '#d5dae1',
    surfaceContainerHighest: '#cacfd6',

    background: '#e0e5ec',
    onBackground: '#333333',

    outline: '#7a8a9a',
    outlineVariant: 'transparent',

    scrim: '#000000',
    shadow: '#babecc',

    inverseSurface: '#333333',
    inverseOnSurface: '#e0e5ec',
    inversePrimary: '#a78bfa',
  },

  modeColors: {
    bgPrimary: '#e0e5ec',
    bgSurface: '#e0e5ec',
    bgElevated: '#e0e5ec',
    bgInput: '#e0e5ec',
    colorText: '#333333',
    colorTextMuted: '#7a8a9a',
    colorBorder: 'transparent',
    sliderBg: '#e0e5ec',
    btnBg: '#e0e5ec',
    labelBg: '#e0e5ec',
  },

  shadows: {
    container: '8px 8px 16px #babecc, -8px -8px 16px #ffffff',
    track: 'inset 4px 4px 8px #babecc, inset -4px -4px 8px #ffffff',
    slider: '4px 4px 10px #babecc, -4px -4px 10px #ffffff',
    button: '4px 4px 10px #babecc, -4px -4px 10px #ffffff',
    buttonHover: '6px 6px 12px #babecc, -6px -6px 12px #ffffff',
    label: '3px 3px 6px #babecc, -3px -3px 6px #ffffff',
    fieldFocus: 'inset 3px 3px 6px #babecc, inset -3px -3px 6px #ffffff, 0 0 0 2px #6366f1',
  },

  animation: defaultAnimation,
  spacing: defaultSpacing,
  radius: defaultRadius,
  dimensions: {
    ...defaultDimensions,
    borderWidth: '0',
  },
  typography: defaultTypography,
  modeFlags: neuModeFlags,
};
