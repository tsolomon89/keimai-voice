/**
 * Solid Light Theme
 *
 * Light theme with solid backgrounds and smooth gradients.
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

export const solidLight: ThemeData = {
  id: 'solid-light',
  name: 'solid-light',
  displayName: 'Solid Light',
  brightness: 'light',
  family: 'solid',

  colorScheme: {
    primary: '#312e81',
    onPrimary: '#ffffff',
    primaryContainer: '#E8DEF8',
    onPrimaryContainer: '#21005D',

    secondary: '#625B71',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#E8DEF8',
    onSecondaryContainer: '#1D192B',

    tertiary: '#0d9488',
    onTertiary: '#ffffff',
    tertiaryContainer: '#ccfbf1',
    onTertiaryContainer: '#002117',

    error: '#B3261E',
    onError: '#FFFFFF',
    errorContainer: '#F9DEDC',
    onErrorContainer: '#410E0B',

    surface: '#FEF7FF',
    onSurface: '#1D1B20',
    surfaceVariant: '#E7E0EC',
    onSurfaceVariant: '#49454F',
    surfaceDim: '#DED8E1',
    surfaceBright: '#FEF7FF',

    surfaceContainerLowest: '#FFFFFF',
    surfaceContainerLow: '#F7F2FA',
    surfaceContainer: '#F3EDF7',
    surfaceContainerHigh: '#ECE6F0',
    surfaceContainerHighest: '#E6E0E9',

    background: '#FEF7FF',
    onBackground: '#1D1B20',

    outline: '#79747E',
    outlineVariant: '#CAC4D0',

    scrim: '#000000',
    shadow: '#000000',

    inverseSurface: '#313033',
    inverseOnSurface: '#F5EFF7',
    inversePrimary: '#D0BCFF',
  },

  modeColors: {
    bgPrimary: 'linear-gradient(145deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)',
    bgSurface: 'linear-gradient(180deg, #d1d5db 0%, #e5e7eb 100%)',
    bgElevated: 'linear-gradient(145deg, #ffffff, #e8e8ec)',
    bgInput: '#ffffff',
    colorText: '#1f2937',
    colorTextMuted: '#6b7280',
    colorBorder: '#d1d5db',
    sliderBg: '#ffffff',
    btnBg: 'linear-gradient(145deg, #4338ca, #312e81)',
    labelBg: 'linear-gradient(180deg, #f1f5f9 0%, #ffffff 100%)',
  },

  shadows: {
    container: '0 8px 32px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
    track: 'inset 0 2px 6px rgba(0, 0, 0, 0.1)',
    slider: '0 4px 12px rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255, 255, 255, 1)',
    button: '0 4px 12px rgba(0, 0, 0, 0.1), inset 0 1px 0 rgba(255, 255, 255, 1)',
    buttonHover: '0 6px 16px rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255, 255, 255, 1)',
    label: '0 4px 12px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(79, 70, 229, 0.15)',
    fieldFocus: '0 0 0 1px #4f46e5',
  },

  animation: defaultAnimation,
  spacing: defaultSpacing,
  radius: defaultRadius,
  dimensions: defaultDimensions,
  typography: defaultTypography,
  modeFlags: defaultModeFlags,
};
