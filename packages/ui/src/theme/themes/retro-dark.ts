/**
 * Retro Dark Theme
 *
 * Dark theme with 80s/90s inspired chunky borders and pixelated feel.
 */

import type { ThemeData } from '@keimai/shared';
import {
  defaultAnimation,
  defaultSpacing,
  retroRadius,
  defaultDimensions,
  retroTypography,
  retroModeFlags,
} from './defaults';

export const retroDark: ThemeData = {
  id: 'retro-dark',
  name: 'retro-dark',
  displayName: 'Retro Dark',
  brightness: 'dark',
  family: 'retro',

  colorScheme: {
    primary: '#fcd34d',
    onPrimary: '#451a03',
    primaryContainer: '#78350f',
    onPrimaryContainer: '#fef3c7',

    secondary: '#3b4994',
    onSecondary: '#ffffff',
    secondaryContainer: '#1e3a8a',
    onSecondaryContainer: '#dbeafe',

    tertiary: '#3b4994',
    onTertiary: '#ffffff',
    tertiaryContainer: '#1a1c2c',
    onTertiaryContainer: '#93c5fd',

    error: '#ef4444',
    onError: '#ffffff',
    errorContainer: '#7f1d1d',
    onErrorContainer: '#fecaca',

    surface: '#1a1c2c',
    onSurface: '#f4d35e',
    surfaceVariant: '#29366f',
    onSurfaceVariant: '#93c5fd',
    surfaceDim: '#0f0f14',
    surfaceBright: '#29366f',

    surfaceContainerLowest: '#0f0f14',
    surfaceContainerLow: '#151722',
    surfaceContainer: '#1a1c2c',
    surfaceContainerHigh: '#232840',
    surfaceContainerHighest: '#29366f',

    background: '#1a1c2c',
    onBackground: '#f4d35e',

    outline: '#f4d35e',
    outlineVariant: '#3b4994',

    scrim: '#000000',
    shadow: '#0f0f14',

    inverseSurface: '#f4d35e',
    inverseOnSurface: '#1a1c2c',
    inversePrimary: '#92400e',
  },

  modeColors: {
    bgPrimary: '#1a1c2c',
    bgSurface: '#1a1c2c',
    bgElevated: '#29366f',
    bgInput: '#1a1c2c',
    colorText: '#f4d35e',
    colorTextMuted: '#3b4994',
    colorBorder: '#f4d35e',
    sliderBg: '#451a03',
    sliderBorder: '2px solid #fcd34d',
    btnBg: 'linear-gradient(180deg, #fcd34d, #fbbf24)',
    labelBg: '#1a1c2c',
  },

  shadows: {
    container: '6px 6px 0 #0f0f14, inset -2px -2px 0 #1a1c2c, inset 2px 2px 0 #3b4994',
    track: 'inset 2px 2px 0 #0f0f14',
    slider: 'inset -2px -2px 0 #c9a227, inset 2px 2px 0 #fff7b2',
    button: '4px 4px 0 #0f0f14, inset -2px -2px 0 #c9a227, inset 2px 2px 0 #fff7b2',
    buttonHover: '5px 5px 0 #0f0f14, inset -2px -2px 0 #c9a227, inset 2px 2px 0 #fff7b2',
    label: '3px 3px 0 #0f0f14, inset -1px -1px 0 #c9a227, inset 1px 1px 0 #fff7b2',
    fieldFocus: '4px 4px 0 #0f0f14, 0 0 0 2px #f4d35e',
  },

  animation: defaultAnimation,
  spacing: defaultSpacing,
  radius: retroRadius,
  dimensions: {
    ...defaultDimensions,
    borderWidth: '3px',
  },
  typography: retroTypography,
  modeFlags: retroModeFlags,
};
