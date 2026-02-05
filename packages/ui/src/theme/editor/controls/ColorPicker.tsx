/**
 * Color Picker Control
 *
 * A styled color input with label and hex display.
 */

import React, { useState, useCallback } from 'react';

interface ColorPickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  description?: string;
}

export function ColorPicker({
  label,
  value,
  onChange,
  description,
}: ColorPickerProps) {
  const [localValue, setLocalValue] = useState(value);

  const handleColorChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    onChange(newValue);
  }, [onChange]);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    // Only propagate valid hex colors
    if (/^#[0-9A-Fa-f]{6}$/.test(newValue)) {
      onChange(newValue);
    }
  }, [onChange]);

  // Update local value when prop changes
  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  // Normalize color to hex for the input (handle rgba, etc.)
  const normalizedColor = normalizeToHex(value);

  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-on-surface-variant uppercase tracking-wide">
        {label}
      </label>

      <div className="flex items-center gap-2">
        {/* Color swatch input */}
        <div
          className="relative w-10 h-10 rounded-lg overflow-hidden border border-outline-variant"
          style={{ background: value }}
        >
          <input
            type="color"
            value={normalizedColor}
            onChange={handleColorChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            aria-label={`${label} color picker`}
          />
        </div>

        {/* Hex input */}
        <input
          type="text"
          value={localValue}
          onChange={handleTextChange}
          placeholder="#000000"
          className="
            flex-1 px-3 py-2 rounded-lg
            bg-surface-container border border-outline-variant
            text-on-surface text-sm font-mono
            focus:outline-none focus:ring-2 focus:ring-primary
          "
        />
      </div>

      {description && (
        <p className="text-xs text-on-surface-variant">{description}</p>
      )}
    </div>
  );
}

/**
 * Normalize a CSS color value to hex format for the color input.
 * Returns black if parsing fails.
 */
function normalizeToHex(color: string): string {
  // Already hex
  if (/^#[0-9A-Fa-f]{6}$/.test(color)) {
    return color;
  }

  // Short hex
  if (/^#[0-9A-Fa-f]{3}$/.test(color)) {
    const r = color[1];
    const g = color[2];
    const b = color[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }

  // Try to parse using canvas (works for named colors, rgb, rgba, etc.)
  if (typeof document !== 'undefined') {
    try {
      const ctx = document.createElement('canvas').getContext('2d');
      if (ctx) {
        ctx.fillStyle = color;
        const computed = ctx.fillStyle;
        if (computed.startsWith('#')) {
          return computed;
        }
        // Parse rgb(r, g, b) format
        const match = computed.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
        if (match) {
          const r = parseInt(match[1], 10).toString(16).padStart(2, '0');
          const g = parseInt(match[2], 10).toString(16).padStart(2, '0');
          const b = parseInt(match[3], 10).toString(16).padStart(2, '0');
          return `#${r}${g}${b}`;
        }
      }
    } catch {
      // Ignore parsing errors
    }
  }

  return '#000000';
}

/**
 * Color Picker Group
 *
 * A group of related color pickers with a title.
 */
interface ColorPickerGroupProps {
  title: string;
  children: React.ReactNode;
}

export function ColorPickerGroup({ title, children }: ColorPickerGroupProps) {
  return (
    <div className="space-y-4">
      <h4 className="text-sm font-semibold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant pb-2">
        {title}
      </h4>
      <div className="grid grid-cols-2 gap-4">
        {children}
      </div>
    </div>
  );
}
