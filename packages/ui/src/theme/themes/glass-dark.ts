/**
 * Glass Dark Theme
 *
 * Dark theme with glassmorphism effects and backdrop blur.
 */

import type { ThemeData } from '@keimai/shared';
import {
  defaultAnimation,
  defaultSpacing,
  defaultRadius,
  defaultDimensions,
  defaultTypography,
  glassModeFlags,
} from './defaults';

export const glassDark: ThemeData = {
  id: 'glass-dark',
  name: 'glass-dark',
  displayName: 'Glass Dark',
  brightness: 'dark',
  family: 'glass',

  colorScheme: {
    primary: 'rgba(224, 231, 255, 0.9)',
    onPrimary: '#1e1b4b',
    primaryContainer: 'rgba(79, 55, 139, 0.6)',
    onPrimaryContainer: '#EADDFF',

    secondary: 'rgba(204, 194, 220, 0.9)',
    onSecondary: '#332D41',
    secondaryContainer: 'rgba(74, 68, 88, 0.6)',
    onSecondaryContainer: '#E8DEF8',

    tertiary: '#4cda9e',
    onTertiary: '#003825',
    tertiaryContainer: 'rgba(0, 81, 57, 0.6)',
    onTertiaryContainer: '#6ff5dc',

    error: '#F2B8B5',
    onError: '#601410',
    errorContainer: 'rgba(140, 29, 24, 0.6)',
    onErrorContainer: '#F9DEDC',

    surface: 'rgba(20, 18, 24, 0.8)',
    onSurface: '#E6E1E5',
    surfaceVariant: 'rgba(73, 69, 79, 0.6)',
    onSurfaceVariant: '#CAC4D0',
    surfaceDim: 'rgba(20, 18, 24, 0.9)',
    surfaceBright: 'rgba(59, 56, 62, 0.8)',

    surfaceContainerLowest: 'rgba(15, 13, 19, 0.9)',
    surfaceContainerLow: 'rgba(29, 27, 32, 0.8)',
    surfaceContainer: 'rgba(33, 31, 38, 0.7)',
    surfaceContainerHigh: 'rgba(43, 41, 48, 0.6)',
    surfaceContainerHighest: 'rgba(54, 52, 59, 0.5)',

    background: '#0f0f1a',
    onBackground: '#E6E1E5',

    outline: 'rgba(147, 143, 153, 0.6)',
    outlineVariant: 'rgba(73, 69, 79, 0.4)',

    scrim: 'rgba(0, 0, 0, 0.5)',
    shadow: 'rgba(0, 0, 0, 0.3)',

    inverseSurface: '#E6E1E5',
    inverseOnSurface: '#313033',
    inversePrimary: '#6750A4',
  },

  modeColors: {
    bgPrimary: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #0d0d1a 100%)',
    bgSurface: 'rgba(0, 0, 0, 0.3)',
    bgElevated: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
    bgInput: 'rgba(255, 255, 255, 0.05)',
    colorText: '#ffffff',
    colorTextMuted: 'rgba(255, 255, 255, 0.5)',
    colorBorder: 'rgba(255, 255, 255, 0.2)',
    sliderBg: 'rgba(30, 27, 75, 0.5)',
    btnBg: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%)',
    labelBg: 'rgba(15, 15, 26, 0.8)',
  },

  shadows: {
    container: '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
    track: 'inset 0 2px 10px rgba(0, 0, 0, 0.5)',
    slider: '0 4px 20px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.3)',
    button: '0 4px 20px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
    buttonHover: '0 6px 24px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
    label: '0 4px 20px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.2)',
    fieldFocus: '0 0 0 1px rgba(255, 255, 255, 0.5)',
  },

  animation: defaultAnimation,
  spacing: defaultSpacing,
  radius: defaultRadius,
  dimensions: defaultDimensions,
  typography: defaultTypography,
  modeFlags: glassModeFlags,
};
