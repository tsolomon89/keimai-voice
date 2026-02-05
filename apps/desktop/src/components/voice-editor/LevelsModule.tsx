import { ParameterSlider, ParameterToggle, Preset } from '@keimai/ui';
import { ProcessingModule } from './ProcessingModule';

export interface LevelsParams {
  enabled: boolean;
  // Normalization
  normalizeEnabled: boolean;
  targetLufs: number; // -24 to -6
  // Compression
  compressionEnabled: boolean;
  compressionAmount: number; // 0-100, maps to threshold/ratio
  // Advanced compression
  threshold: number; // dB
  ratio: number; // 1:1 to 20:1
  attack: number; // ms
  release: number; // ms
  knee: number; // dB
  makeupGain: number; // dB
  // Limiter
  limiterEnabled: boolean;
  limiterCeiling: number; // dB
}

export const DEFAULT_LEVELS_PARAMS: LevelsParams = {
  enabled: false,
  normalizeEnabled: true,
  targetLufs: -16,
  compressionEnabled: false,
  compressionAmount: 30,
  threshold: -20,
  ratio: 4,
  attack: 10,
  release: 100,
  knee: 6,
  makeupGain: 0,
  limiterEnabled: false,
  limiterCeiling: -1,
};

const PRESETS: Preset[] = [
  { id: 'broadcast', label: 'Broadcast Ready', description: '-16 LUFS with light compression' },
  { id: 'podcast', label: 'Podcast', description: '-18 LUFS with moderate compression' },
  { id: 'normalize', label: 'Normalize Only', description: 'Just normalize to -16 LUFS' },
  { id: 'dynamic', label: 'Dynamic', description: 'Preserve dynamics, light normalization' },
];

const PRESET_VALUES: Record<string, Partial<LevelsParams>> = {
  broadcast: {
    normalizeEnabled: true,
    targetLufs: -16,
    compressionEnabled: true,
    compressionAmount: 40,
    threshold: -18,
    ratio: 4,
    attack: 10,
    release: 100,
    limiterEnabled: true,
    limiterCeiling: -1,
  },
  podcast: {
    normalizeEnabled: true,
    targetLufs: -18,
    compressionEnabled: true,
    compressionAmount: 50,
    threshold: -20,
    ratio: 5,
    attack: 15,
    release: 150,
    limiterEnabled: true,
    limiterCeiling: -1,
  },
  normalize: {
    normalizeEnabled: true,
    targetLufs: -16,
    compressionEnabled: false,
    compressionAmount: 0,
    limiterEnabled: false,
  },
  dynamic: {
    normalizeEnabled: true,
    targetLufs: -20,
    compressionEnabled: false,
    compressionAmount: 0,
    limiterEnabled: false,
  },
};

interface LevelsModuleProps {
  params: LevelsParams;
  onChange: (params: LevelsParams) => void;
  selectedPresetId: string | null;
  onPresetChange: (presetId: string | null) => void;
}

export const LevelsModule = ({
  params,
  onChange,
  selectedPresetId,
  onPresetChange,
}: LevelsModuleProps) => {
  const handlePresetSelect = (preset: Preset) => {
    const presetValues = PRESET_VALUES[preset.id];
    if (presetValues) {
      onChange({ ...params, ...presetValues });
      onPresetChange(preset.id);
    }
  };

  const handleParamChange = <K extends keyof LevelsParams>(
    key: K,
    value: LevelsParams[K]
  ) => {
    onChange({ ...params, [key]: value });
    onPresetChange(null);
  };

  // Map compression amount (0-100) to threshold/ratio
  const handleCompressionAmountChange = (amount: number) => {
    // Higher amount = lower threshold, higher ratio
    const threshold = -10 - (amount / 100) * 30; // -10 to -40 dB
    const ratio = 2 + (amount / 100) * 8; // 2:1 to 10:1
    onChange({
      ...params,
      compressionAmount: amount,
      threshold,
      ratio,
    });
    onPresetChange(null);
  };

  return (
    <ProcessingModule
      title="LEVELS & DYNAMICS"
      enabled={params.enabled}
      onEnabledChange={(enabled) => handleParamChange('enabled', enabled)}
      presets={PRESETS}
      selectedPresetId={selectedPresetId}
      onPresetSelect={handlePresetSelect}
      advancedContent={
        <div className="space-y-6">
          {/* Compression Advanced */}
          <div className="space-y-3">
            <h5 className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
              Compression
            </h5>
            <ParameterSlider
              label="Threshold"
              value={params.threshold}
              onChange={(v) => handleParamChange('threshold', v)}
              min={-60}
              max={0}
              step={1}
              unit="dB"
            />
            <ParameterSlider
              label="Ratio"
              value={params.ratio}
              onChange={(v) => handleParamChange('ratio', v)}
              min={1}
              max={20}
              step={0.5}
              formatValue={(v) => `${v}:1`}
            />
            <ParameterSlider
              label="Attack"
              value={params.attack}
              onChange={(v) => handleParamChange('attack', v)}
              min={0.1}
              max={100}
              step={0.1}
              unit="ms"
            />
            <ParameterSlider
              label="Release"
              value={params.release}
              onChange={(v) => handleParamChange('release', v)}
              min={10}
              max={1000}
              step={10}
              unit="ms"
            />
            <ParameterSlider
              label="Knee"
              value={params.knee}
              onChange={(v) => handleParamChange('knee', v)}
              min={0}
              max={20}
              step={1}
              unit="dB"
            />
            <ParameterSlider
              label="Makeup Gain"
              value={params.makeupGain}
              onChange={(v) => handleParamChange('makeupGain', v)}
              min={0}
              max={24}
              step={0.5}
              unit="dB"
              formatValue={(v) => `+${v}`}
            />
          </div>

          {/* Limiter Advanced */}
          <div className="space-y-3">
            <h5 className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
              Limiter
            </h5>
            <ParameterToggle
              label="Enable Limiter"
              checked={params.limiterEnabled}
              onChange={(v) => handleParamChange('limiterEnabled', v)}
            />
            <ParameterSlider
              label="Ceiling"
              value={params.limiterCeiling}
              onChange={(v) => handleParamChange('limiterCeiling', v)}
              min={-6}
              max={0}
              step={0.1}
              unit="dB"
              disabled={!params.limiterEnabled}
            />
          </div>
        </div>
      }
    >
      {/* Tier 2: Main controls */}
      <div className="space-y-4">
        {/* Normalize */}
        <div className="flex items-center gap-4">
          <ParameterToggle
            label="Normalize"
            checked={params.normalizeEnabled}
            onChange={(v) => handleParamChange('normalizeEnabled', v)}
            className="min-w-[140px]"
          />
          <div className="flex-1">
            <ParameterSlider
              label=""
              value={params.targetLufs}
              onChange={(v) => handleParamChange('targetLufs', v)}
              min={-24}
              max={-6}
              step={1}
              unit=" LUFS"
              disabled={!params.normalizeEnabled}
            />
          </div>
        </div>

        {/* Compression */}
        <div className="flex items-center gap-4">
          <ParameterToggle
            label="Compression"
            checked={params.compressionEnabled}
            onChange={(v) => handleParamChange('compressionEnabled', v)}
            className="min-w-[140px]"
          />
          <div className="flex-1">
            <ParameterSlider
              label=""
              value={params.compressionAmount}
              onChange={handleCompressionAmountChange}
              min={0}
              max={100}
              step={1}
              unit="%"
              disabled={!params.compressionEnabled}
            />
          </div>
        </div>
      </div>
    </ProcessingModule>
  );
};

LevelsModule.displayName = 'LevelsModule';
