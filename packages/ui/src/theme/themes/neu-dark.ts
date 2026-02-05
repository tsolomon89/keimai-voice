/**
 * Neumorphic Dark Theme
 *
 * Dark theme with soft shadows creating embossed/debossed effects.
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

export const neuDark: ThemeData = {
  id: 'neu-dark',
  name: 'neu-dark',
  displayName: 'Neumorphic Dark',
  brightness: 'dark',
  family: 'neumorphic',

  colorScheme: {
    primary: '#c4b5fd',
    onPrimary: '#2e1065',
    primaryContainer: '#3b2a5e',
    onPrimaryContainer: '#ede9fe',

    secondary: '#a5b4fc',
    onSecondary: '#1e1b4b',
    secondaryContainer: '#312e81',
    onSecondaryContainer: '#e0e7ff',

    tertiary: '#2dd4bf',
    onTertiary: '#003825',
    tertiaryContainer: '#203531',
    onTertiaryContainer: '#6ff5dc',

    error: '#fca5a5',
    onError: '#7f1d1d',
    errorContainer: '#450a0a',
    onErrorContainer: '#fee2e2',

    surface: '#2d2d3a',
    onSurface: '#e0e0e0',
    surfaceVariant: '#3a3a4a',
    onSurfaceVariant: '#a0a0b0',
    surfaceDim: '#252530',
    surfaceBright: '#404050',

    surfaceContainerLowest: '#1e1e28',
    surfaceContainerLow: '#252530',
    surfaceContainer: '#2d2d3a',
    surfaceContainerHigh: '#353545',
    surfaceContainerHighest: '#3c3c4c',

    background: '#2d2d3a',
    onBackground: '#e0e0e0',

    outline: '#6a6a7e',
    outlineVariant: 'transparent',

    scrim: '#000000',
    shadow: '#1e1e28',

    inverseSurface: '#e0e0e0',
    inverseOnSurface: '#2d2d3a',
    inversePrimary: '#7c3aed',
  },

  modeColors: {
    bgPrimary: '#2d2d3a',
    bgSurface: '#2d2d3a',
    bgElevated: '#2d2d3a',
    bgInput: '#2d2d3a',
    colorText: '#e0e0e0',
    colorTextMuted: '#6a6a7e',
    colorBorder: 'transparent',
    sliderBg: '#2d2d3a',
    btnBg: '#2d2d3a',
    labelBg: '#2d2d3a',
  },

  shadows: {
    container: '8px 8px 16px #1e1e28, -8px -8px 16px #3c3c4c',
    track: 'inset 4px 4px 8px #1e1e28, inset -4px -4px 8px #3c3c4c',
    slider: '4px 4px 10px #1e1e28, -4px -4px 10px #3c3c4c, inset 0 1px 0 rgba(255,255,255,0.05)',
    button: '4px 4px 10px #1e1e28, -4px -4px 10px #3c3c4c',
    buttonHover: '6px 6px 12px #1e1e28, -6px -6px 12px #3c3c4c',
    label: '3px 3px 6px #1e1e28, -3px -3px 6px #3c3c4c',
    fieldFocus: 'inset 3px 3px 6px #1e1e28, inset -3px -3px 6px #3c3c4c, 0 0 0 2px #a78bfa',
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
