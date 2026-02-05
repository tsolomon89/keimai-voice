import { ParameterSlider, ParameterSelect, Preset } from '@keimai/ui';
import { ProcessingModule } from './ProcessingModule';

export interface EQBand {
  frequency: number; // Hz
  gain: number; // dB, -12 to +12
  q: number; // 0.1 to 10
  type: 'lowshelf' | 'peak' | 'highshelf';
}

export interface EqualizerParams {
  enabled: boolean;
  bands: EQBand[];
}

export const DEFAULT_EQ_BANDS: EQBand[] = [
  { frequency: 80, gain: 0, q: 0.7, type: 'lowshelf' },
  { frequency: 300, gain: 0, q: 1.0, type: 'peak' },
  { frequency: 1000, gain: 0, q: 1.0, type: 'peak' },
  { frequency: 4000, gain: 0, q: 1.0, type: 'peak' },
  { frequency: 12000, gain: 0, q: 0.7, type: 'highshelf' },
];

export const DEFAULT_EQ_PARAMS: EqualizerParams = {
  enabled: false,
  bands: DEFAULT_EQ_BANDS,
};

const PRESETS: Preset[] = [
  { id: 'voice', label: 'Voice Clarity', description: 'Enhance speech clarity and presence' },
  { id: 'warm', label: 'Warm', description: 'Add warmth with low-mid boost' },
  { id: 'bright', label: 'Bright', description: 'Boost high frequencies for airiness' },
  { id: 'flat', label: 'Flat', description: 'Reset all bands to zero' },
];

const PRESET_VALUES: Record<string, EQBand[]> = {
  voice: [
    { frequency: 80, gain: -3, q: 0.7, type: 'lowshelf' },
    { frequency: 300, gain: -2, q: 1.0, type: 'peak' },
    { frequency: 1000, gain: 0, q: 1.0, type: 'peak' },
    { frequency: 4000, gain: 3, q: 1.0, type: 'peak' },
    { frequency: 12000, gain: 2, q: 0.7, type: 'highshelf' },
  ],
  warm: [
    { frequency: 80, gain: 2, q: 0.7, type: 'lowshelf' },
    { frequency: 300, gain: 3, q: 1.0, type: 'peak' },
    { frequency: 1000, gain: 1, q: 1.0, type: 'peak' },
    { frequency: 4000, gain: -1, q: 1.0, type: 'peak' },
    { frequency: 12000, gain: -2, q: 0.7, type: 'highshelf' },
  ],
  bright: [
    { frequency: 80, gain: -2, q: 0.7, type: 'lowshelf' },
    { frequency: 300, gain: -1, q: 1.0, type: 'peak' },
    { frequency: 1000, gain: 0, q: 1.0, type: 'peak' },
    { frequency: 4000, gain: 3, q: 1.0, type: 'peak' },
    { frequency: 12000, gain: 4, q: 0.7, type: 'highshelf' },
  ],
  flat: DEFAULT_EQ_BANDS,
};

const BAND_TYPE_OPTIONS = [
  { value: 'lowshelf', label: 'Low Shelf' },
  { value: 'peak', label: 'Peak' },
  { value: 'highshelf', label: 'High Shelf' },
];

interface EqualizerModuleProps {
  params: EqualizerParams;
  onChange: (params: EqualizerParams) => void;
  selectedPresetId: string | null;
  onPresetChange: (presetId: string | null) => void;
}

export const EqualizerModule = ({
  params,
  onChange,
  selectedPresetId,
  onPresetChange,
}: EqualizerModuleProps) => {
  const handlePresetSelect = (preset: Preset) => {
    const presetBands = PRESET_VALUES[preset.id];
    if (presetBands) {
      onChange({ ...params, bands: presetBands });
      onPresetChange(preset.id);
    }
  };

  const handleBandChange = (index: number, key: keyof EQBand, value: number | string) => {
    const newBands = [...params.bands];
    newBands[index] = { ...newBands[index], [key]: value };
    onChange({ ...params, bands: newBands });
    onPresetChange(null);
  };

  const formatFreq = (hz: number) => {
    if (hz >= 1000) return `${(hz / 1000).toFixed(1)}k`;
    return `${hz}`;
  };

  return (
    <ProcessingModule
      title="EQUALIZATION"
      enabled={params.enabled}
      onEnabledChange={(enabled) => onChange({ ...params, enabled })}
      presets={PRESETS}
      selectedPresetId={selectedPresetId}
      onPresetSelect={handlePresetSelect}
      advancedContent={
        <div className="space-y-6">
          {params.bands.map((band, idx) => (
            <div key={idx} className="space-y-3 pb-4 border-b border-outline-variant last:border-0 last:pb-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-on-surface">
                  Band {idx + 1}: {formatFreq(band.frequency)}Hz
                </span>
              </div>
              <ParameterSlider
                label="Frequency"
                value={band.frequency}
                onChange={(v) => handleBandChange(idx, 'frequency', v)}
                min={20}
                max={20000}
                step={10}
                unit="Hz"
                formatValue={formatFreq}
              />
              <ParameterSlider
                label="Gain"
                value={band.gain}
                onChange={(v) => handleBandChange(idx, 'gain', v)}
                min={-12}
                max={12}
                step={0.5}
                unit="dB"
                formatValue={(v) => (v >= 0 ? `+${v}` : `${v}`)}
              />
              <ParameterSlider
                label="Q Factor"
                value={band.q}
                onChange={(v) => handleBandChange(idx, 'q', v)}
                min={0.1}
                max={10}
                step={0.1}
              />
              <ParameterSelect
                label="Type"
                value={band.type}
                onChange={(v) => handleBandChange(idx, 'type', v as EQBand['type'])}
                options={BAND_TYPE_OPTIONS}
              />
            </div>
          ))}
        </div>
      }
    >
      {/* Tier 2: Visual EQ with gain sliders */}
      <div className="flex items-end justify-between gap-2 h-32 px-4">
        {params.bands.map((band, idx) => (
          <div key={idx} className="flex flex-col items-center gap-2 flex-1">
            {/* Vertical slider representation */}
            <div className="relative h-20 w-full flex flex-col items-center">
              <input
                type="range"
                min={-12}
                max={12}
                step={0.5}
                value={band.gain}
                onChange={(e) => handleBandChange(idx, 'gain', parseFloat(e.target.value))}
                className="h-20 w-8 appearance-none bg-transparent cursor-pointer"
                style={{
                  writingMode: 'vertical-lr',
                  direction: 'rtl',
                }}
              />
            </div>
            <span className="text-xs text-on-surface-variant font-mono">
              {band.gain >= 0 ? `+${band.gain}` : band.gain}
            </span>
            <span className="text-xs text-on-surface-variant/60">
              {formatFreq(band.frequency)}
            </span>
          </div>
        ))}
      </div>
    </ProcessingModule>
  );
};

EqualizerModule.displayName = 'EqualizerModule';
