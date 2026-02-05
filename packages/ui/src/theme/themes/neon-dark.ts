/**
 * Neon Dark Theme
 *
 * Dark theme with cyberpunk-style glowing neon effects.
 */

import type { ThemeData } from '@keimai/shared';
import {
  defaultAnimation,
  defaultSpacing,
  defaultRadius,
  defaultDimensions,
  defaultTypography,
  neonDarkModeFlags,
} from './defaults';

export const neonDark: ThemeData = {
  id: 'neon-dark',
  name: 'neon-dark',
  displayName: 'Neon Dark',
  brightness: 'dark',
  family: 'neon',

  colorScheme: {
    primary: '#00ffff',
    onPrimary: '#000000',
    primaryContainer: '#003333',
    onPrimaryContainer: '#00ffff',

    secondary: '#ff00ff',
    onSecondary: '#000000',
    secondaryContainer: '#330033',
    onSecondaryContainer: '#ff00ff',

    tertiary: '#ff00ff',
    onTertiary: '#000000',
    tertiaryContainer: '#3d003d',
    onTertiaryContainer: '#ff66ff',

    error: '#ff4444',
    onError: '#000000',
    errorContainer: '#440000',
    onErrorContainer: '#ff8888',

    surface: '#0a0a0f',
    onSurface: '#00ffff',
    surfaceVariant: '#0d0d12',
    onSurfaceVariant: 'rgba(0, 255, 255, 0.6)',
    surfaceDim: '#050508',
    surfaceBright: '#151520',

    surfaceContainerLowest: '#000000',
    surfaceContainerLow: '#050508',
    surfaceContainer: '#0a0a0f',
    surfaceContainerHigh: '#0d0d12',
    surfaceContainerHighest: '#101015',

    background: '#0a0a0f',
    onBackground: '#00ffff',

    outline: '#00ffff',
    outlineVariant: 'rgba(0, 255, 255, 0.3)',

    scrim: '#000000',
    shadow: 'rgba(0, 255, 255, 0.2)',

    inverseSurface: '#00ffff',
    inverseOnSurface: '#000000',
    inversePrimary: '#006666',
  },

  modeColors: {
    bgPrimary: '#0a0a0f',
    bgSurface: '#0a0a0f',
    bgElevated: '#0d0d12',
    bgInput: '#0a0a0f',
    colorText: '#00ffff',
    colorTextMuted: 'rgba(0, 255, 255, 0.4)',
    colorBorder: '#00ffff',
    sliderBg: 'rgba(0, 0, 0, 0.8)',
    sliderBorder: '2px solid #00ffff',
    btnBg: '#00ffff',
    labelBg: '#0a0a0f',
  },

  shadows: {
    container: '0 0 20px rgba(0, 255, 255, 0.3), 0 0 40px rgba(0, 255, 255, 0.1), inset 0 0 20px rgba(0, 255, 255, 0.05)',
    track: 'inset 0 0 10px rgba(0, 0, 0, 0.8)',
    slider: '0 0 15px rgba(255, 0, 255, 0.6), 0 0 30px rgba(255, 0, 255, 0.3), inset 0 0 15px rgba(255, 0, 255, 0.2)',
    button: '0 0 15px rgba(0, 255, 255, 0.4), 0 0 30px rgba(0, 255, 255, 0.2), inset 0 0 15px rgba(0, 255, 255, 0.1)',
    buttonHover: '0 0 20px rgba(0, 255, 255, 0.6), 0 0 40px rgba(0, 255, 255, 0.3), inset 0 0 20px rgba(0, 255, 255, 0.15)',
    label: '0 0 15px rgba(255, 0, 255, 0.4), 0 0 30px rgba(255, 0, 255, 0.2)',
    fieldFocus: '0 0 20px rgba(255, 0, 255, 0.4), 0 0 0 1px #ff00ff, inset 0 0 15px rgba(255, 0, 255, 0.1)',
  },

  animation: defaultAnimation,
  spacing: defaultSpacing,
  radius: defaultRadius,
  dimensions: defaultDimensions,
  typography: defaultTypography,
  modeFlags: neonDarkModeFlags,
};
