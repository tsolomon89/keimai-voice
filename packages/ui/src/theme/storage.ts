/**
 * Keimai Theme System - Storage Utilities
 *
 * Handles persistence of theme preferences to localStorage.
 * Includes version tracking for future migrations.
 */

import type { ThemePreferences } from '@keimai/shared';
import { validateThemePreferences, validateThemeStorage } from '@keimai/shared';

/** Current storage schema version */
const STORAGE_VERSION = 1;

/** Storage wrapper with version for migrations */
interface StorageWrapper {
  version: number;
  data: ThemePreferences;
}

/**
 * Theme storage utilities for localStorage persistence.
 */
export const themeStorage = {
  /**
   * Load theme preferences from localStorage.
   * Returns null if not found or invalid.
   */
  load(key: string): ThemePreferences | null {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;

      const parsed = JSON.parse(raw);

      // Check if it's a versioned wrapper
      const wrapper = validateThemeStorage(parsed);
      if (wrapper) {
        // Handle version migrations if needed
        if (wrapper.version !== STORAGE_VERSION) {
          return this.migrate(wrapper);
        }
        return wrapper.data;
      }

      // Try parsing as raw preferences (legacy format)
      const legacy = validateThemePreferences(parsed);
      if (legacy) {
        // Upgrade to versioned format
        this.save(key, legacy);
        return legacy;
      }

      return null;
    } catch (e) {
      console.warn('[ThemeStorage] Failed to load preferences:', e);
      return null;
    }
  },

  /**
   * Save theme preferences to localStorage.
   */
  save(key: string, preferences: ThemePreferences): boolean {
    try {
      const wrapper: StorageWrapper = {
        version: STORAGE_VERSION,
        data: preferences,
      };
      localStorage.setItem(key, JSON.stringify(wrapper));
      return true;
    } catch (e) {
      console.error('[ThemeStorage] Failed to save preferences:', e);
      return false;
    }
  },

  /**
   * Migrate old storage format to current version.
   * Returns null to use defaults if migration fails.
   */
  migrate(wrapper: StorageWrapper): ThemePreferences | null {
    try {
      // Version 1 is current, no migrations needed yet
      // Future migrations would go here:
      // if (wrapper.version === 1) { ... migrate to v2 ... }

      console.info(`[ThemeStorage] Migrating from v${wrapper.version} to v${STORAGE_VERSION}`);

      // For now, return the data as-is if it validates
      const validated = validateThemePreferences(wrapper.data);
      return validated;
    } catch (e) {
      console.warn('[ThemeStorage] Migration failed:', e);
      return null;
    }
  },

  /**
   * Clear stored preferences.
   */
  clear(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.error('[ThemeStorage] Failed to clear preferences:', e);
    }
  },

  /**
   * Check if preferences exist in storage.
   */
  exists(key: string): boolean {
    try {
      return localStorage.getItem(key) !== null;
    } catch {
      return false;
    }
  },
};

/**
 * Default storage key for theme preferences.
 */
export const DEFAULT_STORAGE_KEY = 'keimai-theme-preferences';

/**
 * Get default theme preferences.
 */
export function getDefaultPreferences(): ThemePreferences {
  return {
    activeThemeId: 'solid-dark',
    customizations: [],
    systemPreference: false,
    defaultLightTheme: 'solid-light',
    defaultDarkTheme: 'solid-dark',
  };
}

/**
 * Detect system color scheme preference.
 */
export function getSystemPreference(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'dark';

  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/**
 * Subscribe to system color scheme changes.
 */
export function subscribeToSystemPreference(
  callback: (preference: 'light' | 'dark') => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const handler = (e: MediaQueryListEvent) => {
    callback(e.matches ? 'dark' : 'light');
  };

  mediaQuery.addEventListener('change', handler);

  return () => {
    mediaQuery.removeEventListener('change', handler);
  };
}
