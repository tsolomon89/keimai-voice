import { ParameterSlider, ParameterSelect, Preset } from '@keimai/ui';
import { ProcessingModule } from './ProcessingModule';

export interface NoiseReductionParams {
  enabled: boolean;
  strength: number; // 0-100, maps to prop_decrease
  // Advanced params
  spectralFloor: number; // dB, typically -80 to -40
  propDecrease: number; // 0-1
  fftSize: number; // 512, 1024, 2048, 4096
  nThresh: number; // 1-3
  timeSmoothingMs: number; // 0-50
  freqSmoothingHz: number; // 0-500
}

export const DEFAULT_NOISE_REDUCTION_PARAMS: NoiseReductionParams = {
  enabled: false,
  strength: 50,
  spectralFloor: -80,
  propDecrease: 0.8,
  fftSize: 2048,
  nThresh: 1.5,
  timeSmoothingMs: 10,
  freqSmoothingHz: 100,
};

const PRESETS: Preset[] = [
  { id: 'light', label: 'Light', description: 'Subtle noise reduction, preserves natural sound' },
  { id: 'medium', label: 'Medium', description: 'Balanced noise reduction for most recordings' },
  { id: 'heavy', label: 'Heavy', description: 'Aggressive noise reduction for noisy environments' },
];

const PRESET_VALUES: Record<string, Partial<NoiseReductionParams>> = {
  light: { strength: 25, propDecrease: 0.5, nThresh: 1.0 },
  medium: { strength: 50, propDecrease: 0.8, nThresh: 1.5 },
  heavy: { strength: 85, propDecrease: 1.0, nThresh: 2.5 },
};

const FFT_OPTIONS = [
  { value: 512, label: '512' },
  { value: 1024, label: '1024' },
  { value: 2048, label: '2048 (Default)' },
  { value: 4096, label: '4096' },
];

interface NoiseReductionModuleProps {
  params: NoiseReductionParams;
  onChange: (params: NoiseReductionParams) => void;
  selectedPresetId: string | null;
  onPresetChange: (presetId: string | null) => void;
}

export const NoiseReductionModule = ({
  params,
  onChange,
  selectedPresetId,
  onPresetChange,
}: NoiseReductionModuleProps) => {
  const handlePresetSelect = (preset: Preset) => {
    const presetValues = PRESET_VALUES[preset.id];
    if (presetValues) {
      onChange({ ...params, ...presetValues });
      onPresetChange(preset.id);
    }
  };

  const handleParamChange = <K extends keyof NoiseReductionParams>(
    key: K,
    value: NoiseReductionParams[K]
  ) => {
    onChange({ ...params, [key]: value });
    onPresetChange(null); // Clear preset when manually adjusting
  };

  // Map strength (0-100) to prop_decrease (0-1) for display
  const handleStrengthChange = (strength: number) => {
    const propDecrease = strength / 100;
    onChange({ ...params, strength, propDecrease });
    onPresetChange(null);
  };

  return (
    <ProcessingModule
      title="NOISE REDUCTION"
      enabled={params.enabled}
      onEnabledChange={(enabled) => handleParamChange('enabled', enabled)}
      presets={PRESETS}
      selectedPresetId={selectedPresetId}
      onPresetSelect={handlePresetSelect}
      advancedContent={
        <div className="space-y-4">
          <ParameterSlider
            label="Spectral Floor"
            value={params.spectralFloor}
            onChange={(v) => handleParamChange('spectralFloor', v)}
            min={-100}
            max={-20}
            step={1}
            unit="dB"
          />
          <ParameterSlider
            label="Prop Decrease"
            value={params.propDecrease}
            onChange={(v) => handleParamChange('propDecrease', v)}
            min={0}
            max={1}
            step={0.05}
            formatValue={(v) => v.toFixed(2)}
          />
          <ParameterSelect
            label="FFT Size"
            value={params.fftSize}
            onChange={(v) => handleParamChange('fftSize', v as number)}
            options={FFT_OPTIONS}
          />
          <ParameterSlider
            label="N-Thresh"
            value={params.nThresh}
            onChange={(v) => handleParamChange('nThresh', v)}
            min={0.5}
            max={3}
            step={0.1}
          />
          <ParameterSlider
            label="Time Smooth"
            value={params.timeSmoothingMs}
            onChange={(v) => handleParamChange('timeSmoothingMs', v)}
            min={0}
            max={50}
            step={1}
            unit="ms"
          />
          <ParameterSlider
            label="Freq Smooth"
            value={params.freqSmoothingHz}
            onChange={(v) => handleParamChange('freqSmoothingHz', v)}
            min={0}
            max={500}
            step={10}
            unit="Hz"
          />
        </div>
      }
    >
      {/* Tier 2: Main control */}
      <ParameterSlider
        label="Strength"
        value={params.strength}
        onChange={handleStrengthChange}
        min={0}
        max={100}
        step={1}
        unit="%"
      />
    </ProcessingModule>
  );
};

NoiseReductionModule.displayName = 'NoiseReductionModule';
