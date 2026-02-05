/**
 * Theme Picker Component
 *
 * A grid of theme preview buttons for quick theme selection.
 */

import React from 'react';
import { useTheme, useThemeActions, useThemeState } from '../ThemeContext';
import { themeFamilies } from '../themes';
import type { ThemeData, ThemeFamily } from '@keimai/shared';

interface ThemePickerProps {
  /** Show only light or dark themes */
  filterBrightness?: 'light' | 'dark';
  /** Show only specific families */
  filterFamilies?: ThemeFamily[];
  /** Callback when theme changes */
  onThemeChange?: (themeId: string) => void;
  /** Compact mode with smaller buttons */
  compact?: boolean;
}

export function ThemePicker({
  filterBrightness,
  filterFamilies,
  onThemeChange,
  compact = false,
}: ThemePickerProps) {
  const currentTheme = useTheme();
  const { setTheme } = useThemeActions();
  const { availableThemes } = useThemeState();

  // Filter themes based on props
  const filteredThemes = availableThemes.filter(theme => {
    if (filterBrightness && theme.brightness !== filterBrightness) {
      return false;
    }
    if (filterFamilies && !filterFamilies.includes(theme.family)) {
      return false;
    }
    return true;
  });

  const handleSelect = (themeId: string) => {
    setTheme(themeId);
    onThemeChange?.(themeId);
  };

  return (
    <div
      className={`grid gap-2 ${compact ? 'grid-cols-4' : 'grid-cols-2'}`}
    >
      {filteredThemes.map(theme => (
        <ThemePreviewButton
          key={theme.id}
          theme={theme}
          isActive={theme.id === currentTheme.id}
          onClick={() => handleSelect(theme.id)}
          compact={compact}
        />
      ))}
    </div>
  );
}

interface ThemePreviewButtonProps {
  theme: ThemeData;
  isActive: boolean;
  onClick: () => void;
  compact: boolean;
}

function ThemePreviewButton({
  theme,
  isActive,
  onClick,
  compact,
}: ThemePreviewButtonProps) {
  // Generate inline styles based on theme for accurate preview
  const previewStyles: React.CSSProperties = {
    background: theme.modeColors.bgSurface,
    color: theme.colorScheme.primary,
    borderColor: isActive ? theme.colorScheme.primary : theme.modeColors.colorBorder,
  };

  // Add family-specific styles
  if (theme.family === 'glass') {
    previewStyles.backdropFilter = 'blur(8px)';
  }

  return (
    <button
      type="button"
      onClick={onClick}
      style={previewStyles}
      className={`
        relative rounded-xl transition-all duration-200
        border-2 text-center font-medium
        hover:scale-[1.02] active:scale-[0.98]
        ${compact ? 'p-2 text-xs' : 'p-4 text-sm'}
        ${isActive ? 'ring-2 ring-offset-2 ring-offset-background' : ''}
      `}
    >
      <span className="relative z-10">{theme.displayName}</span>

      {/* Active indicator */}
      {isActive && (
        <div
          className="absolute top-1 right-1 w-2 h-2 rounded-full"
          style={{ background: theme.colorScheme.primary }}
        />
      )}
    </button>
  );
}

/**
 * Theme Family Tabs for filtering
 */
interface ThemeFamilyTabsProps {
  selectedFamily: ThemeFamily | 'all';
  onSelectFamily: (family: ThemeFamily | 'all') => void;
}

export function ThemeFamilyTabs({
  selectedFamily,
  onSelectFamily,
}: ThemeFamilyTabsProps) {
  return (
    <div className="flex flex-wrap gap-2 mb-4">
      <FamilyTab
        family="all"
        displayName="All"
        isSelected={selectedFamily === 'all'}
        onClick={() => onSelectFamily('all')}
      />
      {themeFamilies.map(({ family, displayName }) => (
        <FamilyTab
          key={family}
          family={family}
          displayName={displayName}
          isSelected={selectedFamily === family}
          onClick={() => onSelectFamily(family)}
        />
      ))}
    </div>
  );
}

interface FamilyTabProps {
  family: ThemeFamily | 'all';
  displayName: string;
  isSelected: boolean;
  onClick: () => void;
}

function FamilyTab({ displayName, isSelected, onClick }: FamilyTabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        px-3 py-1.5 rounded-full text-sm font-medium transition-colors
        ${isSelected
          ? 'bg-primary text-on-primary'
          : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
        }
      `}
    >
      {displayName}
    </button>
  );
}

/**
 * Brightness Toggle (Light/Dark mode switch)
 */
interface BrightnessToggleProps {
  onToggle?: () => void;
}

export function BrightnessToggle({ onToggle }: BrightnessToggleProps) {
  const theme = useTheme();
  const { setTheme } = useThemeActions();
  const { availableThemes, preferences } = useThemeState();

  const handleToggle = () => {
    // Find the corresponding theme with opposite brightness
    const targetBrightness = theme.brightness === 'dark' ? 'light' : 'dark';

    // Try to find same family with different brightness
    let targetTheme = availableThemes.find(
      t => t.family === theme.family && t.brightness === targetBrightness
    );

    // Fallback to default for that brightness
    if (!targetTheme) {
      const defaultId = targetBrightness === 'dark'
        ? preferences.defaultDarkTheme
        : preferences.defaultLightTheme;
      targetTheme = availableThemes.find(t => t.id === defaultId);
    }

    if (targetTheme) {
      setTheme(targetTheme.id);
      onToggle?.();
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="
        flex items-center gap-2 px-4 py-2 rounded-full
        bg-surface-container hover:bg-surface-container-high
        text-on-surface transition-colors
      "
      aria-label={`Switch to ${theme.brightness === 'dark' ? 'light' : 'dark'} mode`}
    >
      <span className="text-lg">
        {theme.brightness === 'dark' ? '🌙' : '☀️'}
      </span>
      <span className="text-sm font-medium">
        {theme.brightness === 'dark' ? 'Dark' : 'Light'}
      </span>
    </button>
  );
}
