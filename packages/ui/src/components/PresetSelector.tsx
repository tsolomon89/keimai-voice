export interface Preset {
  id: string;
  label: string;
  description?: string;
}

export interface PresetSelectorProps {
  presets: Preset[];
  selectedId: string | null;
  onSelect: (preset: Preset) => void;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const PresetSelector = ({
  presets,
  selectedId,
  onSelect,
  label,
  size = 'sm',
  className = '',
}: PresetSelectorProps) => {
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
  };

  return (
    <div className={`flex items-center gap-2 flex-wrap ${className}`}>
      {label && (
        <span className="text-sm text-on-surface-variant font-medium mr-2">
          {label}
        </span>
      )}
      {presets.map((preset) => {
        const isSelected = selectedId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelect(preset)}
            title={preset.description}
            className={`${sizeClasses[size]} rounded-full font-medium transition-all ${
              isSelected
                ? 'bg-secondary-container text-on-secondary-container shadow-sm'
                : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
};

PresetSelector.displayName = 'PresetSelector';
