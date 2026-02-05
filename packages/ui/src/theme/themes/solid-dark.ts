/**
 * Solid Dark Theme
 *
 * Dark theme with solid backgrounds and smooth gradients.
 * The default dark theme for the application.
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

export const solidDark: ThemeData = {
  id: 'solid-dark',
  name: 'solid-dark',
  displayName: 'Solid Dark',
  brightness: 'dark',
  family: 'solid',

  colorScheme: {
    // Primary
    primary: '#a5b4fc',
    onPrimary: '#1e1b4b',
    primaryContainer: '#4F378B',
    onPrimaryContainer: '#EADDFF',

    // Secondary
    secondary: '#CCC2DC',
    onSecondary: '#332D41',
    secondaryContainer: '#4A4458',
    onSecondaryContainer: '#E8DEF8',

    // Tertiary
    tertiary: '#2dd4bf',
    onTertiary: '#003825',
    tertiaryContainer: '#005139',
    onTertiaryContainer: '#6ff5dc',

    // Error
    error: '#F2B8B5',
    onError: '#601410',
    errorContainer: '#8C1D18',
    onErrorContainer: '#F9DEDC',

    // Surface
    surface: '#141218',
    onSurface: '#E6E1E5',
    surfaceVariant: '#49454F',
    onSurfaceVariant: '#CAC4D0',
    surfaceDim: '#141218',
    surfaceBright: '#3B383E',

    // Surface Container
    surfaceContainerLowest: '#0F0D13',
    surfaceContainerLow: '#1D1B20',
    surfaceContainer: '#211F26',
    surfaceContainerHigh: '#2B2930',
    surfaceContainerHighest: '#36343B',

    // Background
    background: '#141218',
    onBackground: '#E6E1E5',

    // Outline
    outline: '#938F99',
    outlineVariant: '#49454F',

    // Scrim & Shadow
    scrim: '#000000',
    shadow: '#000000',

    // Inverse
    inverseSurface: '#E6E1E5',
    inverseOnSurface: '#313033',
    inversePrimary: '#6750A4',
  },

  modeColors: {
    bgPrimary: 'linear-gradient(145deg, #1a1a2e 0%, #16213e 50%, #0f0f23 100%)',
    bgSurface: 'linear-gradient(180deg, #0d0d1a 0%, #151528 100%)',
    bgElevated: 'linear-gradient(145deg, #2a2a4a, #1e1e38)',
    bgInput: 'rgba(13, 13, 26, 0.8)',
    colorText: '#ffffff',
    colorTextMuted: '#9ca3af',
    colorBorder: '#4b5563',
    sliderBg: '#1e1b4b',
    btnBg: 'linear-gradient(145deg, #a5b4fc, #818cf8)',
    labelBg: 'linear-gradient(180deg, #1e1e38 0%, #151528 100%)',
  },

  shadows: {
    container: '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05), inset 0 -1px 0 rgba(0, 0, 0, 0.3)',
    track: 'inset 0 2px 8px rgba(0, 0, 0, 0.6)',
    slider: '0 4px 15px rgba(99, 102, 241, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
    button: '0 4px 15px rgba(99, 102, 241, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
    buttonHover: '0 6px 20px rgba(99, 102, 241, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
    label: '0 4px 12px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(99, 102, 241, 0.2)',
    fieldFocus: '0 0 0 1px #6366f1',
  },

  animation: defaultAnimation,
  spacing: defaultSpacing,
  radius: defaultRadius,
  dimensions: defaultDimensions,
  typography: defaultTypography,
  modeFlags: defaultModeFlags,
};
