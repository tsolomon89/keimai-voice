/**
 * Keimai Theme System - Theme HOC Utilities
 *
 * Higher-order components and render props for theme access.
 * Provides Flutter-like composition patterns for React.
 */

import { type ComponentType, type ReactNode } from 'react';
import type { ThemeData } from '@keimai/shared';
import { useTheme, useThemeSelector } from './ThemeContext';

/**
 * Props injected by withTheme HOC
 */
export interface WithThemeProps {
  theme: ThemeData;
}

/**
 * Higher-order component that provides theme via props.
 * Similar to Flutter's ThemeExtension concept.
 *
 * @example
 * interface MyComponentProps extends WithThemeProps {
 *   title: string;
 * }
 *
 * function MyComponent({ title, theme }: MyComponentProps) {
 *   return <div style={{ color: theme.colorScheme.primary }}>{title}</div>;
 * }
 *
 * export default withTheme(MyComponent);
 */
export function withTheme<P extends WithThemeProps>(
  WrappedComponent: ComponentType<P>
): ComponentType<Omit<P, keyof WithThemeProps>> {
  const displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component';

  const ThemedComponent = (props: Omit<P, keyof WithThemeProps>) => {
    const theme = useTheme();
    return <WrappedComponent {...(props as P)} theme={theme} />;
  };

  ThemedComponent.displayName = `withTheme(${displayName})`;

  return ThemedComponent;
}

/**
 * Render prop component for theme access.
 * Similar to Flutter's Builder pattern.
 *
 * @example
 * <ThemeBuilder>
 *   {(theme) => (
 *     <div style={{ background: theme.colorScheme.surface }}>
 *       Content
 *     </div>
 *   )}
 * </ThemeBuilder>
 */
export function ThemeBuilder({
  children,
}: {
  children: (theme: ThemeData) => ReactNode;
}) {
  const theme = useTheme();
  return <>{children(theme)}</>;
}

/**
 * Conditional rendering based on theme brightness.
 * Renders different content for light vs dark mode.
 *
 * @example
 * <BrightnessBuilder
 *   light={<LightModeIcon />}
 *   dark={<DarkModeIcon />}
 * />
 */
export function BrightnessBuilder({
  light,
  dark,
}: {
  light: ReactNode;
  dark: ReactNode;
}) {
  const brightness = useThemeSelector(t => t.brightness);
  return <>{brightness === 'dark' ? dark : light}</>;
}

/**
 * Conditionally render based on theme family.
 *
 * @example
 * <ThemeFamilyBuilder
 *   neon={<NeonGlowEffect />}
 *   glass={<GlassBlurEffect />}
 *   default={null}
 * />
 */
export function ThemeFamilyBuilder({
  solid,
  glass,
  neumorphic,
  neon,
  retro,
  outline,
  custom,
  default: defaultContent,
}: {
  solid?: ReactNode;
  glass?: ReactNode;
  neumorphic?: ReactNode;
  neon?: ReactNode;
  retro?: ReactNode;
  outline?: ReactNode;
  custom?: ReactNode;
  default?: ReactNode;
}) {
  const family = useThemeSelector(t => t.family);

  switch (family) {
    case 'solid':
      return <>{solid ?? defaultContent}</>;
    case 'glass':
      return <>{glass ?? defaultContent}</>;
    case 'neumorphic':
      return <>{neumorphic ?? defaultContent}</>;
    case 'neon':
      return <>{neon ?? defaultContent}</>;
    case 'retro':
      return <>{retro ?? defaultContent}</>;
    case 'outline':
      return <>{outline ?? defaultContent}</>;
    case 'custom':
      return <>{custom ?? defaultContent}</>;
    default:
      return <>{defaultContent}</>;
  }
}

/**
 * Render only when a specific mode flag is enabled.
 *
 * @example
 * <ThemeModeEffect mode="neonMode">
 *   <NeonGlowOverlay />
 * </ThemeModeEffect>
 */
export function ThemeModeEffect({
  mode,
  children,
}: {
  mode: 'useBackdropBlur' | 'neuMode' | 'neonMode' | 'retroMode';
  children: ReactNode;
}) {
  const isEnabled = useThemeSelector(t => t.modeFlags[mode]);
  return isEnabled ? <>{children}</> : null;
}

/**
 * Provides CSS class names based on current theme.
 *
 * @example
 * <ThemeClassBuilder>
 *   {(classes) => (
 *     <div className={classes.surface}>Content</div>
 *   )}
 * </ThemeClassBuilder>
 */
export function ThemeClassBuilder({
  children,
}: {
  children: (classes: ThemeClasses) => ReactNode;
}) {
  const theme = useTheme();

  const classes: ThemeClasses = {
    // Brightness
    isDark: theme.brightness === 'dark',
    isLight: theme.brightness === 'light',

    // Family
    family: theme.family,
    isSolid: theme.family === 'solid',
    isGlass: theme.family === 'glass',
    isNeumorphic: theme.family === 'neumorphic',
    isNeon: theme.family === 'neon',
    isRetro: theme.family === 'retro',
    isOutline: theme.family === 'outline',

    // Mode flags
    hasBackdropBlur: theme.modeFlags.useBackdropBlur,
    hasNeuMode: theme.modeFlags.neuMode,
    hasNeonMode: theme.modeFlags.neonMode,
    hasRetroMode: theme.modeFlags.retroMode,

    // Utility function for conditional classes
    when: (condition: boolean, className: string) => condition ? className : '',
  };

  return <>{children(classes)}</>;
}

interface ThemeClasses {
  isDark: boolean;
  isLight: boolean;
  family: string;
  isSolid: boolean;
  isGlass: boolean;
  isNeumorphic: boolean;
  isNeon: boolean;
  isRetro: boolean;
  isOutline: boolean;
  hasBackdropBlur: boolean;
  hasNeuMode: boolean;
  hasNeonMode: boolean;
  hasRetroMode: boolean;
  when: (condition: boolean, className: string) => string;
}
