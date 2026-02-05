/**
 * Glass Light Theme
 *
 * Light theme with glassmorphism effects and backdrop blur.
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

export const glassLight: ThemeData = {
  id: 'glass-light',
  name: 'glass-light',
  displayName: 'Glass Light',
  brightness: 'light',
  family: 'glass',

  colorScheme: {
    primary: '#312e81',
    onPrimary: '#ffffff',
    primaryContainer: 'rgba(232, 222, 248, 0.7)',
    onPrimaryContainer: '#21005D',

    secondary: '#625B71',
    onSecondary: '#FFFFFF',
    secondaryContainer: 'rgba(232, 222, 248, 0.7)',
    onSecondaryContainer: '#1D192B',

    tertiary: '#0d9488',
    onTertiary: '#ffffff',
    tertiaryContainer: 'rgba(204, 251, 241, 0.7)',
    onTertiaryContainer: '#002117',

    error: '#B3261E',
    onError: '#FFFFFF',
    errorContainer: 'rgba(249, 222, 220, 0.7)',
    onErrorContainer: '#410E0B',

    surface: 'rgba(254, 247, 255, 0.8)',
    onSurface: '#1D1B20',
    surfaceVariant: 'rgba(231, 224, 236, 0.7)',
    onSurfaceVariant: '#49454F',
    surfaceDim: 'rgba(222, 216, 225, 0.8)',
    surfaceBright: 'rgba(254, 247, 255, 0.9)',

    surfaceContainerLowest: 'rgba(255, 255, 255, 0.9)',
    surfaceContainerLow: 'rgba(247, 242, 250, 0.8)',
    surfaceContainer: 'rgba(243, 237, 247, 0.7)',
    surfaceContainerHigh: 'rgba(236, 230, 240, 0.6)',
    surfaceContainerHighest: 'rgba(230, 224, 233, 0.5)',

    background: '#faf5ff',
    onBackground: '#1D1B20',

    outline: 'rgba(121, 116, 126, 0.6)',
    outlineVariant: 'rgba(202, 196, 208, 0.5)',

    scrim: 'rgba(0, 0, 0, 0.3)',
    shadow: 'rgba(0, 0, 0, 0.1)',

    inverseSurface: '#313033',
    inverseOnSurface: '#F5EFF7',
    inversePrimary: '#D0BCFF',
  },

  modeColors: {
    bgPrimary: 'linear-gradient(135deg, #e0e7ff 0%, #fce7f3 50%, #dbeafe 100%)',
    bgSurface: 'rgba(0, 0, 0, 0.06)',
    bgElevated: 'linear-gradient(135deg, rgba(255, 255, 255, 0.7) 0%, rgba(255, 255, 255, 0.4) 100%)',
    bgInput: 'rgba(255, 255, 255, 0.6)',
    colorText: '#1f2937',
    colorTextMuted: 'rgba(0, 0, 0, 0.5)',
    colorBorder: 'rgba(255, 255, 255, 0.8)',
    sliderBg: 'rgba(255, 255, 255, 0.9)',
    btnBg: 'linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0.6) 100%)',
    labelBg: 'rgba(255, 255, 255, 0.7)',
  },

  shadows: {
    container: '0 8px 32px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 1)',
    track: 'inset 0 2px 8px rgba(0, 0, 0, 0.08)',
    slider: '0 4px 20px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 1)',
    button: '0 4px 20px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 1)',
    buttonHover: '0 6px 24px rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255, 255, 255, 1)',
    label: '0 4px 20px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(99, 102, 241, 0.3)',
    fieldFocus: '0 0 0 1px #6366f1',
  },

  animation: defaultAnimation,
  spacing: defaultSpacing,
  radius: defaultRadius,
  dimensions: defaultDimensions,
  typography: defaultTypography,
  modeFlags: glassModeFlags,
};
