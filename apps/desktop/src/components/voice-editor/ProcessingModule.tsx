import { ReactNode } from 'react';
import { Card, ParameterToggle, ParameterGroup, PresetSelector, Preset } from '@keimai/ui';

export interface ProcessingModuleProps {
  title: string;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  presets?: Preset[];
  selectedPresetId?: string | null;
  onPresetSelect?: (preset: Preset) => void;
  children: ReactNode;
  advancedContent?: ReactNode;
  className?: string;
}

export const ProcessingModule = ({
  title,
  enabled,
  onEnabledChange,
  presets,
  selectedPresetId,
  onPresetSelect,
  children,
  advancedContent,
  className = '',
}: ProcessingModuleProps) => {
  return (
    <Card className={`p-6 ${className}`}>
      {/* Header Row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <ParameterToggle
            label=""
            checked={enabled}
            onChange={onEnabledChange}
          />
          <h3 className="text-lg font-medium text-on-surface tracking-wide">
            {title}
          </h3>
        </div>
        {presets && presets.length > 0 && onPresetSelect && (
          <PresetSelector
            presets={presets}
            selectedId={selectedPresetId || null}
            onSelect={onPresetSelect}
          />
        )}
      </div>

      {/* Main Controls (Tier 2) */}
      <div className={`space-y-4 transition-opacity ${enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
        {children}

        {/* Advanced Section (Tier 3) */}
        {advancedContent && (
          <ParameterGroup title="Advanced" collapsible defaultExpanded={false}>
            {advancedContent}
          </ParameterGroup>
        )}
      </div>
    </Card>
  );
};

ProcessingModule.displayName = 'ProcessingModule';
