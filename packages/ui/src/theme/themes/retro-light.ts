/**
 * Retro Light Theme
 *
 * Light theme with vintage 80s/90s inspired chunky borders and warm tones.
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

export const retroLight: ThemeData = {
  id: 'retro-light',
  name: 'retro-light',
  displayName: 'Retro Light',
  brightness: 'light',
  family: 'retro',

  colorScheme: {
    primary: '#7c2d12',
    onPrimary: '#ffffff',
    primaryContainer: '#fdba74',
    onPrimaryContainer: '#431407',

    secondary: '#5d4e37',
    onSecondary: '#f7e8d0',
    secondaryContainer: '#c9b99a',
    onSecondaryContainer: '#3d3222',

    tertiary: '#5d4e37',
    onTertiary: '#f7e8d0',
    tertiaryContainer: '#a89880',
    onTertiaryContainer: '#3d3222',

    error: '#dc2626',
    onError: '#ffffff',
    errorContainer: '#fecaca',
    onErrorContainer: '#7f1d1d',

    surface: '#f7e8d0',
    onSurface: '#5d4e37',
    surfaceVariant: '#e8dcc8',
    onSurfaceVariant: '#78716c',
    surfaceDim: '#e8dcc8',
    surfaceBright: '#fef3e2',

    surfaceContainerLowest: '#fef3e2',
    surfaceContainerLow: '#fdf0db',
    surfaceContainer: '#f7e8d0',
    surfaceContainerHigh: '#e8dcc8',
    surfaceContainerHighest: '#c9b99a',

    background: '#f7e8d0',
    onBackground: '#5d4e37',

    outline: '#5d4e37',
    outlineVariant: '#a89880',

    scrim: 'rgba(0, 0, 0, 0.3)',
    shadow: '#8b7355',

    inverseSurface: '#5d4e37',
    inverseOnSurface: '#f7e8d0',
    inversePrimary: '#fb923c',
  },

  modeColors: {
    bgPrimary: '#f7e8d0',
    bgSurface: '#e8dcc8',
    bgElevated: '#c9b99a',
    bgInput: '#e8dcc8',
    colorText: '#5d4e37',
    colorTextMuted: '#a89880',
    colorBorder: '#5d4e37',
    sliderBg: '#fff7ed',
    sliderBorder: '2px solid #7c2d12',
    btnBg: 'linear-gradient(180deg, #7c2d12, #9a3412)',
    labelBg: '#e8dcc8',
  },

  shadows: {
    container: '6px 6px 0 #8b7355, inset -2px -2px 0 #a89880, inset 2px 2px 0 #e8dcc8',
    track: 'inset 2px 2px 0 #c9b99a',
    slider: 'inset -2px -2px 0 #8b3420, inset 2px 2px 0 #f07858',
    button: '4px 4px 0 #8b7355, inset -2px -2px 0 #8b3420, inset 2px 2px 0 #f07858',
    buttonHover: '5px 5px 0 #8b7355, inset -2px -2px 0 #8b3420, inset 2px 2px 0 #f07858',
    label: '3px 3px 0 #8b7355, inset -1px -1px 0 #8b3420, inset 1px 1px 0 #f07858',
    fieldFocus: '4px 4px 0 #8b7355, 0 0 0 2px #d4583a',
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
