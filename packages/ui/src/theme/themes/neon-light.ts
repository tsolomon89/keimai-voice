/**
 * Neon Light Theme
 *
 * Light theme with soft glowing purple/pink effects.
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

export const neonLight: ThemeData = {
  id: 'neon-light',
  name: 'neon-light',
  displayName: 'Neon Light',
  brightness: 'light',
  family: 'neon',

  colorScheme: {
    primary: '#7e22ce',
    onPrimary: '#ffffff',
    primaryContainer: '#f3e8ff',
    onPrimaryContainer: '#581c87',

    secondary: '#c026d3',
    onSecondary: '#ffffff',
    secondaryContainer: '#fae8ff',
    onSecondaryContainer: '#86198f',

    tertiary: '#c026d3',
    onTertiary: '#ffffff',
    tertiaryContainer: '#fae8ff',
    onTertiaryContainer: '#86198f',

    error: '#dc2626',
    onError: '#ffffff',
    errorContainer: '#fee2e2',
    onErrorContainer: '#7f1d1d',

    surface: '#faf5ff',
    onSurface: '#7c3aed',
    surfaceVariant: '#f5f3ff',
    onSurfaceVariant: '#a78bfa',
    surfaceDim: '#ede9fe',
    surfaceBright: '#ffffff',

    surfaceContainerLowest: '#ffffff',
    surfaceContainerLow: '#fefcff',
    surfaceContainer: '#faf5ff',
    surfaceContainerHigh: '#f5f3ff',
    surfaceContainerHighest: '#ede9fe',

    background: '#faf5ff',
    onBackground: '#7c3aed',

    outline: '#c084fc',
    outlineVariant: '#e9d5ff',

    scrim: 'rgba(0, 0, 0, 0.3)',
    shadow: 'rgba(192, 132, 252, 0.3)',

    inverseSurface: '#7c3aed',
    inverseOnSurface: '#ffffff',
    inversePrimary: '#d8b4fe',
  },

  modeColors: {
    bgPrimary: 'linear-gradient(135deg, #fdf4ff 0%, #faf5ff 50%, #f5f3ff 100%)',
    bgSurface: 'rgba(250, 245, 255, 0.8)',
    bgElevated: 'rgba(255, 255, 255, 0.9)',
    bgInput: 'rgba(255, 255, 255, 0.9)',
    colorText: '#7c3aed',
    colorTextMuted: '#d8b4fe',
    colorBorder: '#c084fc',
    sliderBg: '#ffffff',
    btnBg: 'linear-gradient(135deg, #7e22ce, #6b21a8)',
    labelBg: 'rgba(255, 255, 255, 0.9)',
  },

  shadows: {
    container: '0 0 20px rgba(192, 132, 252, 0.3), 0 0 40px rgba(192, 132, 252, 0.15)',
    track: 'inset 0 2px 6px rgba(168, 85, 247, 0.1)',
    slider: '0 0 15px rgba(232, 121, 249, 0.5), 0 0 30px rgba(192, 132, 252, 0.3)',
    button: '0 0 15px rgba(232, 121, 249, 0.5), 0 0 30px rgba(192, 132, 252, 0.3)',
    buttonHover: '0 0 20px rgba(232, 121, 249, 0.7), 0 0 40px rgba(192, 132, 252, 0.4)',
    label: '0 0 15px rgba(168, 85, 247, 0.4), 0 0 30px rgba(192, 132, 252, 0.2)',
    fieldFocus: '0 0 20px rgba(168, 85, 247, 0.4), 0 0 0 1px #a855f7',
  },

  animation: defaultAnimation,
  spacing: defaultSpacing,
  radius: defaultRadius,
  dimensions: {
    ...defaultDimensions,
    borderWidth: '2px',
  },
  typography: defaultTypography,
  modeFlags: defaultModeFlags,
};
