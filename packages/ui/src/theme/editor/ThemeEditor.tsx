/**
 * Theme Editor Component
 *
 * A comprehensive UI for customizing theme colors and properties.
 * Allows users to modify, save, reset, and export theme preferences.
 */

import React, { useState, useCallback, useMemo } from 'react';
import { useTheme, useThemeActions, useThemeState } from '../ThemeContext';
import { mergeThemeWithOverrides } from '../utils';
import { ThemePicker, ThemeFamilyTabs, BrightnessToggle } from './ThemePicker';
import { ColorPicker, ColorPickerGroup } from './controls';
import type { ThemeData, DeepPartial, ThemeFamily } from '@keimai/shared';

interface ThemeEditorProps {
  /** Called when user closes the editor */
  onClose?: () => void;
  /** Show only the theme picker without customization */
  pickerOnly?: boolean;
}

export function ThemeEditor({ onClose, pickerOnly = false }: ThemeEditorProps) {
  const theme = useTheme();
  useThemeState(); // Access state for subscriptions
  const { customizeTheme, resetCustomizations, exportPreferences, importPreferences } = useThemeActions();

  const [activeSection, setActiveSection] = useState<'picker' | 'colors' | 'surfaces'>('picker');
  const [pendingChanges, setPendingChanges] = useState<DeepPartial<ThemeData>>({});
  const [selectedFamily, setSelectedFamily] = useState<ThemeFamily | 'all'>('all');

  // Preview theme with pending changes
  const previewTheme = useMemo(() => {
    if (Object.keys(pendingChanges).length === 0) {
      return theme;
    }
    return mergeThemeWithOverrides(theme, pendingChanges);
  }, [theme, pendingChanges]);

  // Handle color change
  const handleColorChange = useCallback((path: string[], value: string) => {
    setPendingChanges(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      let current = updated;

      for (let i = 0; i < path.length - 1; i++) {
        current[path[i]] = current[path[i]] || {};
        current = current[path[i]];
      }

      current[path[path.length - 1]] = value;
      return updated;
    });
  }, []);

  // Apply pending changes
  const handleApply = useCallback(() => {
    if (Object.keys(pendingChanges).length === 0) return;
    customizeTheme(theme.id, pendingChanges);
    setPendingChanges({});
  }, [theme.id, pendingChanges, customizeTheme]);

  // Reset customizations
  const handleReset = useCallback(() => {
    resetCustomizations(theme.id);
    setPendingChanges({});
  }, [theme.id, resetCustomizations]);

  // Export preferences
  const handleExport = useCallback(() => {
    const json = exportPreferences();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `keimai-theme-${theme.id}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [exportPreferences, theme.id]);

  // Import preferences
  const handleImport = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const json = event.target?.result as string;
      const success = importPreferences(json);
      if (!success) {
        alert('Failed to import theme preferences. Invalid format.');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  }, [importPreferences]);

  const hasPendingChanges = Object.keys(pendingChanges).length > 0;

  // Picker only mode
  if (pickerOnly) {
    return (
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-on-surface">Appearance</h3>
          <BrightnessToggle />
        </div>
        <ThemeFamilyTabs
          selectedFamily={selectedFamily}
          onSelectFamily={setSelectedFamily}
        />
        <ThemePicker
          filterFamilies={selectedFamily === 'all' ? undefined : [selectedFamily]}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-outline-variant">
        <h2 className="text-xl font-semibold text-on-surface">Theme Editor</h2>
        <div className="flex items-center gap-2">
          <BrightnessToggle />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface"
            >
              Done
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-outline-variant">
        <TabButton
          label="Themes"
          isActive={activeSection === 'picker'}
          onClick={() => setActiveSection('picker')}
        />
        <TabButton
          label="Colors"
          isActive={activeSection === 'colors'}
          onClick={() => setActiveSection('colors')}
        />
        <TabButton
          label="Surfaces"
          isActive={activeSection === 'surfaces'}
          onClick={() => setActiveSection('surfaces')}
        />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeSection === 'picker' && (
          <div className="space-y-4">
            <ThemeFamilyTabs
              selectedFamily={selectedFamily}
              onSelectFamily={setSelectedFamily}
            />
            <ThemePicker
              filterFamilies={selectedFamily === 'all' ? undefined : [selectedFamily]}
            />
          </div>
        )}

        {activeSection === 'colors' && (
          <div className="space-y-6 max-w-2xl">
            <ColorPickerGroup title="Primary Colors">
              <ColorPicker
                label="Primary"
                value={previewTheme.colorScheme.primary}
                onChange={(v) => handleColorChange(['colorScheme', 'primary'], v)}
              />
              <ColorPicker
                label="On Primary"
                value={previewTheme.colorScheme.onPrimary}
                onChange={(v) => handleColorChange(['colorScheme', 'onPrimary'], v)}
              />
              <ColorPicker
                label="Primary Container"
                value={previewTheme.colorScheme.primaryContainer}
                onChange={(v) => handleColorChange(['colorScheme', 'primaryContainer'], v)}
              />
              <ColorPicker
                label="On Primary Container"
                value={previewTheme.colorScheme.onPrimaryContainer}
                onChange={(v) => handleColorChange(['colorScheme', 'onPrimaryContainer'], v)}
              />
            </ColorPickerGroup>

            <ColorPickerGroup title="Secondary Colors">
              <ColorPicker
                label="Secondary"
                value={previewTheme.colorScheme.secondary}
                onChange={(v) => handleColorChange(['colorScheme', 'secondary'], v)}
              />
              <ColorPicker
                label="On Secondary"
                value={previewTheme.colorScheme.onSecondary}
                onChange={(v) => handleColorChange(['colorScheme', 'onSecondary'], v)}
              />
            </ColorPickerGroup>

            <ColorPickerGroup title="Tertiary Colors">
              <ColorPicker
                label="Tertiary"
                value={previewTheme.colorScheme.tertiary}
                onChange={(v) => handleColorChange(['colorScheme', 'tertiary'], v)}
              />
              <ColorPicker
                label="On Tertiary"
                value={previewTheme.colorScheme.onTertiary}
                onChange={(v) => handleColorChange(['colorScheme', 'onTertiary'], v)}
              />
            </ColorPickerGroup>

            <ColorPickerGroup title="Error Colors">
              <ColorPicker
                label="Error"
                value={previewTheme.colorScheme.error}
                onChange={(v) => handleColorChange(['colorScheme', 'error'], v)}
              />
              <ColorPicker
                label="On Error"
                value={previewTheme.colorScheme.onError}
                onChange={(v) => handleColorChange(['colorScheme', 'onError'], v)}
              />
            </ColorPickerGroup>
          </div>
        )}

        {activeSection === 'surfaces' && (
          <div className="space-y-6 max-w-2xl">
            <ColorPickerGroup title="Surface Colors">
              <ColorPicker
                label="Surface"
                value={previewTheme.colorScheme.surface}
                onChange={(v) => handleColorChange(['colorScheme', 'surface'], v)}
              />
              <ColorPicker
                label="On Surface"
                value={previewTheme.colorScheme.onSurface}
                onChange={(v) => handleColorChange(['colorScheme', 'onSurface'], v)}
              />
              <ColorPicker
                label="Surface Variant"
                value={previewTheme.colorScheme.surfaceVariant}
                onChange={(v) => handleColorChange(['colorScheme', 'surfaceVariant'], v)}
              />
              <ColorPicker
                label="On Surface Variant"
                value={previewTheme.colorScheme.onSurfaceVariant}
                onChange={(v) => handleColorChange(['colorScheme', 'onSurfaceVariant'], v)}
              />
            </ColorPickerGroup>

            <ColorPickerGroup title="Background">
              <ColorPicker
                label="Background"
                value={previewTheme.colorScheme.background}
                onChange={(v) => handleColorChange(['colorScheme', 'background'], v)}
              />
              <ColorPicker
                label="On Background"
                value={previewTheme.colorScheme.onBackground}
                onChange={(v) => handleColorChange(['colorScheme', 'onBackground'], v)}
              />
            </ColorPickerGroup>

            <ColorPickerGroup title="Outline">
              <ColorPicker
                label="Outline"
                value={previewTheme.colorScheme.outline}
                onChange={(v) => handleColorChange(['colorScheme', 'outline'], v)}
              />
              <ColorPicker
                label="Outline Variant"
                value={previewTheme.colorScheme.outlineVariant}
                onChange={(v) => handleColorChange(['colorScheme', 'outlineVariant'], v)}
              />
            </ColorPickerGroup>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between p-4 border-t border-outline-variant bg-surface-container">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 text-sm rounded-full border border-outline-variant hover:bg-surface-container-high text-on-surface"
          >
            Export
          </button>
          <label className="px-4 py-2 text-sm rounded-full border border-outline-variant hover:bg-surface-container-high text-on-surface cursor-pointer">
            Import
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 text-sm rounded-full border border-outline-variant hover:bg-surface-container-high text-on-surface"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!hasPendingChanges}
            className={`
              px-4 py-2 text-sm rounded-full font-medium
              ${hasPendingChanges
                ? 'bg-primary text-on-primary hover:opacity-90'
                : 'bg-surface-container text-on-surface-variant cursor-not-allowed'
              }
            `}
          >
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  );
}

interface TabButtonProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
}

function TabButton({ label, isActive, onClick }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        px-6 py-3 text-sm font-medium border-b-2 transition-colors
        ${isActive
          ? 'border-primary text-primary'
          : 'border-transparent text-on-surface-variant hover:text-on-surface'
        }
      `}
    >
      {label}
    </button>
  );
}
