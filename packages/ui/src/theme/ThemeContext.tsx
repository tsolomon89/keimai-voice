/**
 * Keimai Theme System - Theme Context
 *
 * Flutter-inspired React Context implementation for theming.
 * Separates theme data from actions for optimal re-render performance.
 */

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useEffect,
  useReducer,
  type ReactNode,
} from 'react';
import type {
  ThemeData,
  ThemePreferences,
  ThemeCustomization,
  ThemeState,
  ThemeActions,
} from '@keimai/shared';
import { validateThemePreferences } from '@keimai/shared';
import { applyThemeToCSSVariables, applyThemeAttributes, mergeThemeWithOverrides } from './utils';
import {
  themeStorage,
  getDefaultPreferences,
  getSystemPreference,
  subscribeToSystemPreference,
  DEFAULT_STORAGE_KEY,
} from './storage';
import { builtInThemes, getThemeById, defaultThemes } from './themes';

// ============================================================================
// Contexts (Separated for performance - Flutter-inspired)
// ============================================================================

/**
 * Read-only theme data context.
 * Components subscribing to this will re-render when theme changes.
 * Equivalent to Flutter's Theme.of(context)
 */
const ThemeDataContext = createContext<ThemeData | null>(null);

/**
 * Theme actions context.
 * Stable reference - components won't re-render when using only actions.
 * Equivalent to Flutter's context.read<ThemeProvider>()
 */
const ThemeActionsContext = createContext<ThemeActions | null>(null);

/**
 * Full theme state context for advanced use cases.
 */
const ThemeStateContext = createContext<ThemeState | null>(null);

// ============================================================================
// State Reducer
// ============================================================================

type ThemeAction =
  | { type: 'SET_THEME'; payload: string }
  | { type: 'UPDATE_PREFERENCES'; payload: Partial<ThemePreferences> }
  | { type: 'ADD_CUSTOMIZATION'; payload: ThemeCustomization }
  | { type: 'REMOVE_CUSTOMIZATION'; payload: string }
  | { type: 'REGISTER_THEME'; payload: ThemeData }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'RESET_TO_DEFAULTS' };

function themeReducer(state: ThemeState, action: ThemeAction): ThemeState {
  switch (action.type) {
    case 'SET_THEME': {
      const theme = state.availableThemes.find(t => t.id === action.payload);
      if (!theme) {
        console.warn(`[ThemeProvider] Theme not found: ${action.payload}`);
        return state;
      }

      // Apply any existing customization
      const customization = state.preferences.customizations.find(
        c => c.themeId === action.payload
      );

      const activeTheme = customization
        ? mergeThemeWithOverrides(theme, customization.overrides)
        : theme;

      return {
        ...state,
        activeTheme,
        preferences: { ...state.preferences, activeThemeId: action.payload },
      };
    }

    case 'UPDATE_PREFERENCES': {
      return {
        ...state,
        preferences: { ...state.preferences, ...action.payload },
      };
    }

    case 'ADD_CUSTOMIZATION': {
      const existingIndex = state.preferences.customizations.findIndex(
        c => c.themeId === action.payload.themeId
      );

      const customizations = [...state.preferences.customizations];
      if (existingIndex >= 0) {
        customizations[existingIndex] = action.payload;
      } else {
        customizations.push(action.payload);
      }

      // If customizing the active theme, update it immediately
      let activeTheme = state.activeTheme;
      if (action.payload.themeId === state.activeTheme.id) {
        const baseTheme = state.availableThemes.find(t => t.id === action.payload.themeId);
        if (baseTheme) {
          activeTheme = mergeThemeWithOverrides(baseTheme, action.payload.overrides);
        }
      }

      return {
        ...state,
        activeTheme,
        preferences: { ...state.preferences, customizations },
      };
    }

    case 'REMOVE_CUSTOMIZATION': {
      const customizations = state.preferences.customizations.filter(
        c => c.themeId !== action.payload
      );

      // If removing customization for active theme, reset to base theme
      let activeTheme = state.activeTheme;
      if (action.payload === state.activeTheme.id) {
        const baseTheme = state.availableThemes.find(t => t.id === action.payload);
        if (baseTheme) {
          activeTheme = baseTheme;
        }
      }

      return {
        ...state,
        activeTheme,
        preferences: { ...state.preferences, customizations },
      };
    }

    case 'REGISTER_THEME': {
      // Don't add duplicates
      if (state.availableThemes.some(t => t.id === action.payload.id)) {
        console.warn(`[ThemeProvider] Theme already registered: ${action.payload.id}`);
        return state;
      }

      return {
        ...state,
        availableThemes: [...state.availableThemes, action.payload],
      };
    }

    case 'SET_LOADING': {
      return { ...state, isLoading: action.payload };
    }

    case 'SET_ERROR': {
      return { ...state, error: action.payload };
    }

    case 'RESET_TO_DEFAULTS': {
      const defaults = getDefaultPreferences();
      const defaultTheme = getThemeById(defaults.activeThemeId) ?? defaultThemes.dark;

      return {
        ...state,
        preferences: defaults,
        activeTheme: defaultTheme,
      };
    }

    default:
      return state;
  }
}

// ============================================================================
// Provider Component
// ============================================================================

interface ThemeProviderProps {
  children: ReactNode;
  /** Initial theme ID (overrides stored preference) */
  initialThemeId?: string;
  /** Storage key for localStorage */
  storageKey?: string;
  /** Additional themes to register */
  additionalThemes?: ThemeData[];
}

export function ThemeProvider({
  children,
  initialThemeId,
  storageKey = DEFAULT_STORAGE_KEY,
  additionalThemes = [],
}: ThemeProviderProps) {
  // Initialize state from storage or defaults
  const [state, dispatch] = useReducer(themeReducer, null, () => {
    const stored = themeStorage.load(storageKey);
    const preferences = stored ?? getDefaultPreferences();

    // Determine initial theme
    let themeId = initialThemeId ?? preferences.activeThemeId;

    // If system preference is enabled and no explicit initial theme, follow system
    if (!initialThemeId && preferences.systemPreference) {
      const systemPref = getSystemPreference();
      themeId = systemPref === 'dark'
        ? preferences.defaultDarkTheme
        : preferences.defaultLightTheme;
    }

    // Combine built-in themes with additional themes
    const allThemes = [...builtInThemes, ...additionalThemes];
    const baseTheme = allThemes.find(t => t.id === themeId) ?? defaultThemes.dark;

    // Apply any stored customization
    const customization = preferences.customizations.find(c => c.themeId === themeId);
    const activeTheme = customization
      ? mergeThemeWithOverrides(baseTheme, customization.overrides)
      : baseTheme;

    return {
      activeTheme,
      preferences,
      availableThemes: allThemes,
      isLoading: false,
      error: null,
    };
  });

  // Persist preferences on change
  useEffect(() => {
    themeStorage.save(storageKey, state.preferences);
  }, [state.preferences, storageKey]);

  // Apply CSS variables when theme changes
  useEffect(() => {
    applyThemeToCSSVariables(state.activeTheme);
    applyThemeAttributes(state.activeTheme);
  }, [state.activeTheme]);

  // Listen for system preference changes
  useEffect(() => {
    if (!state.preferences.systemPreference) return;

    return subscribeToSystemPreference((preference) => {
      const themeId = preference === 'dark'
        ? state.preferences.defaultDarkTheme
        : state.preferences.defaultLightTheme;
      dispatch({ type: 'SET_THEME', payload: themeId });
    });
  }, [
    state.preferences.systemPreference,
    state.preferences.defaultDarkTheme,
    state.preferences.defaultLightTheme,
  ]);

  // Stable actions reference (won't cause re-renders)
  const actions = useMemo<ThemeActions>(() => ({
    setTheme: (themeId) => {
      dispatch({ type: 'SET_THEME', payload: themeId });
    },

    customizeTheme: (themeId, overrides) => {
      dispatch({
        type: 'ADD_CUSTOMIZATION',
        payload: { themeId, overrides, timestamp: Date.now() },
      });
    },

    resetCustomizations: (themeId) => {
      if (themeId) {
        dispatch({ type: 'REMOVE_CUSTOMIZATION', payload: themeId });
      } else {
        dispatch({ type: 'RESET_TO_DEFAULTS' });
      }
    },

    registerTheme: (theme) => {
      dispatch({ type: 'REGISTER_THEME', payload: theme });
    },

    exportPreferences: () => {
      return JSON.stringify(state.preferences, null, 2);
    },

    importPreferences: (json) => {
      try {
        const parsed = JSON.parse(json);
        const validated = validateThemePreferences(parsed);
        if (validated) {
          dispatch({ type: 'UPDATE_PREFERENCES', payload: validated });
          // Also switch to the imported active theme
          dispatch({ type: 'SET_THEME', payload: validated.activeThemeId });
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },

    setSystemPreference: (enabled) => {
      dispatch({ type: 'UPDATE_PREFERENCES', payload: { systemPreference: enabled } });

      // If enabling, immediately apply system preference
      if (enabled) {
        const systemPref = getSystemPreference();
        const themeId = systemPref === 'dark'
          ? state.preferences.defaultDarkTheme
          : state.preferences.defaultLightTheme;
        dispatch({ type: 'SET_THEME', payload: themeId });
      }
    },
  }), [state.preferences]);

  return (
    <ThemeStateContext.Provider value={state}>
      <ThemeActionsContext.Provider value={actions}>
        <ThemeDataContext.Provider value={state.activeTheme}>
          {children}
        </ThemeDataContext.Provider>
      </ThemeActionsContext.Provider>
    </ThemeStateContext.Provider>
  );
}

// ============================================================================
// Hooks (Flutter-inspired naming)
// ============================================================================

/**
 * Get current theme data. Re-renders when theme changes.
 * Equivalent to Flutter's Theme.of(context)
 *
 * @example
 * const theme = useTheme();
 * console.log(theme.colorScheme.primary);
 */
export function useTheme(): ThemeData {
  const theme = useContext(ThemeDataContext);
  if (!theme) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return theme;
}

/**
 * Get theme actions. Stable reference, never causes re-renders.
 * Equivalent to Flutter's context.read<ThemeProvider>()
 *
 * @example
 * const { setTheme } = useThemeActions();
 * setTheme('neon-dark');
 */
export function useThemeActions(): ThemeActions {
  const actions = useContext(ThemeActionsContext);
  if (!actions) {
    throw new Error('useThemeActions must be used within ThemeProvider');
  }
  return actions;
}

/**
 * Get full theme state for advanced use cases.
 *
 * @example
 * const { availableThemes, preferences } = useThemeState();
 */
export function useThemeState(): ThemeState {
  const state = useContext(ThemeStateContext);
  if (!state) {
    throw new Error('useThemeState must be used within ThemeProvider');
  }
  return state;
}

/**
 * Select specific theme properties with memoization.
 * Only re-renders when selected value changes.
 * Similar to Flutter's Selector widget.
 *
 * @example
 * const primary = useThemeSelector(t => t.colorScheme.primary);
 */
export function useThemeSelector<T>(selector: (theme: ThemeData) => T): T {
  const theme = useTheme();
  return useMemo(() => selector(theme), [theme, selector]);
}

/**
 * Get a specific color from the MD3 color scheme.
 *
 * @example
 * const primary = useThemeColor('primary');
 * const onPrimary = useThemeColor('onPrimary');
 */
export function useThemeColor(
  colorKey: keyof ThemeData['colorScheme']
): string {
  return useThemeSelector(useCallback(
    (theme) => theme.colorScheme[colorKey],
    [colorKey]
  ));
}

/**
 * Get the current theme brightness (light/dark).
 */
export function useThemeBrightness(): 'light' | 'dark' {
  return useThemeSelector(theme => theme.brightness);
}

/**
 * Check if current theme is dark mode.
 */
export function useIsDarkMode(): boolean {
  return useThemeBrightness() === 'dark';
}
