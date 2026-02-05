import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api, VoiceWithMetadata, ProcessingParams } from '../api/client';
import { Button, Card, PresetSelector, Preset } from '@keimai/ui';
import { ArrowLeft, RotateCcw, Loader2 } from 'lucide-react';
import {
  NoiseReductionModule,
  NoiseReductionParams,
  DEFAULT_NOISE_REDUCTION_PARAMS,
} from '../components/voice-editor/NoiseReductionModule';
import {
  EqualizerModule,
  EqualizerParams,
  DEFAULT_EQ_PARAMS,
} from '../components/voice-editor/EqualizerModule';
import {
  LevelsModule,
  LevelsParams,
  DEFAULT_LEVELS_PARAMS,
} from '../components/voice-editor/LevelsModule';
import { WaveformEditor } from '../components/voice-editor/WaveformEditor';
import { AudioPreviewProvider, useAudioPreview } from '../contexts/AudioPreviewContext';

// Global presets that configure all modules at once
const GLOBAL_PRESETS: Preset[] = [
  { id: 'voice-clean', label: 'Voice Clean', description: 'Noise reduction + voice EQ + normalize' },
  { id: 'broadcast-ready', label: 'Broadcast Ready', description: 'Full processing chain for broadcast' },
  { id: 'reset', label: 'Reset All', description: 'Reset all processing to defaults' },
];

// Inner component that uses the audio preview context
const VoiceEditorContent = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const audioPreview = useAudioPreview();

  // Voice data
  const [voice, setVoice] = useState<VoiceWithMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSampleIdx, setSelectedSampleIdx] = useState(0);

  // Playback state
  const [isBypassed, setIsBypassed] = useState(false);

  // Processing state
  const [processing, setProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');

  // Processing parameters
  const [noiseParams, setNoiseParams] = useState<NoiseReductionParams>(DEFAULT_NOISE_REDUCTION_PARAMS);
  const [eqParams, setEqParams] = useState<EqualizerParams>(DEFAULT_EQ_PARAMS);
  const [levelsParams, setLevelsParams] = useState<LevelsParams>(DEFAULT_LEVELS_PARAMS);

  // Preset selections
  const [globalPresetId, setGlobalPresetId] = useState<string | null>(null);
  const [noisePresetId, setNoisePresetId] = useState<string | null>(null);
  const [eqPresetId, setEqPresetId] = useState<string | null>(null);
  const [levelsPresetId, setLevelsPresetId] = useState<string | null>(null);

  // Sample URL for waveform
  const [sampleUrl, setSampleUrl] = useState<string>('');

  useEffect(() => {
    if (id) {
      loadVoice(id);
    }
  }, [id]);

  // Update sample URL when voice or selected sample changes
  useEffect(() => {
    if (voice && voice.samples.length > 0) {
      const filename = voice.samples[selectedSampleIdx];
      setSampleUrl(api.voices.getSampleUrl(voice.id, filename));
    }
  }, [voice, selectedSampleIdx]);

  // Sync EQ params to audio preview for real-time preview
  useEffect(() => {
    audioPreview.updateSettings({
      eqEnabled: eqParams.enabled,
      eqBands: eqParams.bands.map(b => ({
        frequency: b.frequency,
        gain: b.gain,
        q: b.q,
        type: b.type,
      })),
    });
  }, [eqParams]);

  // Sync levels/compression params to audio preview for real-time preview
  useEffect(() => {
    audioPreview.updateSettings({
      compressorEnabled: levelsParams.enabled && levelsParams.compressionEnabled,
      threshold: levelsParams.threshold,
      ratio: levelsParams.ratio,
      attack: levelsParams.attack / 1000, // Convert ms to seconds
      release: levelsParams.release / 1000,
      knee: levelsParams.knee,
      limiterEnabled: levelsParams.enabled && levelsParams.limiterEnabled,
      limiterCeiling: levelsParams.limiterCeiling,
    });
  }, [levelsParams]);

  const loadVoice = async (voiceId: string) => {
    try {
      setLoading(true);
      const voiceData = await api.voices.get(voiceId);
      setVoice(voiceData);
    } catch (e) {
      console.error(e);
      alert('Failed to load voice');
      navigate('/voices');
    } finally {
      setLoading(false);
    }
  };

  const handleGlobalPresetSelect = (preset: Preset) => {
    setGlobalPresetId(preset.id);

    if (preset.id === 'voice-clean') {
      setNoiseParams({ ...DEFAULT_NOISE_REDUCTION_PARAMS, enabled: true, strength: 50 });
      setNoisePresetId('medium');
      setEqParams({ ...DEFAULT_EQ_PARAMS, enabled: true });
      setEqPresetId('voice');
      setLevelsParams({ ...DEFAULT_LEVELS_PARAMS, enabled: true, normalizeEnabled: true });
      setLevelsPresetId('normalize');
    } else if (preset.id === 'broadcast-ready') {
      setNoiseParams({ ...DEFAULT_NOISE_REDUCTION_PARAMS, enabled: true, strength: 60 });
      setNoisePresetId('medium');
      setEqParams({ ...DEFAULT_EQ_PARAMS, enabled: true });
      setEqPresetId('voice');
      setLevelsParams({ ...DEFAULT_LEVELS_PARAMS, enabled: true });
      setLevelsPresetId('broadcast');
    } else if (preset.id === 'reset') {
      setNoiseParams(DEFAULT_NOISE_REDUCTION_PARAMS);
      setNoisePresetId(null);
      setEqParams(DEFAULT_EQ_PARAMS);
      setEqPresetId(null);
      setLevelsParams(DEFAULT_LEVELS_PARAMS);
      setLevelsPresetId(null);
      setGlobalPresetId(null);
    }
  };

  // Convert UI params to API params
  const buildProcessingParams = useCallback((): ProcessingParams => {
    const params: ProcessingParams = {};

    if (noiseParams.enabled) {
      params.noise_reduction = {
        enabled: true,
        strength: noiseParams.strength,
        spectral_floor: noiseParams.spectralFloor,
        prop_decrease: noiseParams.propDecrease,
        n_fft: noiseParams.fftSize,
        n_thresh: noiseParams.nThresh,
        time_smoothing_ms: noiseParams.timeSmoothingMs,
        freq_smoothing_hz: noiseParams.freqSmoothingHz,
      };
    }

    if (eqParams.enabled) {
      params.eq = {
        enabled: true,
        bands: eqParams.bands.map(b => ({
          frequency: b.frequency,
          gain: b.gain,
          q: b.q,
          filter_type: b.type,
        })),
      };
    }

    if (levelsParams.enabled) {
      params.levels = {
        enabled: true,
        normalize_enabled: levelsParams.normalizeEnabled,
        target_lufs: levelsParams.targetLufs,
        compression_enabled: levelsParams.compressionEnabled,
        threshold: levelsParams.threshold,
        ratio: levelsParams.ratio,
        attack_ms: levelsParams.attack,
        release_ms: levelsParams.release,
        knee: levelsParams.knee,
        makeup_gain: levelsParams.makeupGain,
        limiter_enabled: levelsParams.limiterEnabled,
        limiter_ceiling: levelsParams.limiterCeiling,
      };
    }

    return params;
  }, [noiseParams, eqParams, levelsParams]);

  const handleApplyToSample = async () => {
    if (!voice || !id) return;

    const params = buildProcessingParams();

    // Check if any processing is enabled
    if (!params.noise_reduction && !params.eq && !params.levels) {
      alert('No processing enabled. Enable at least one processing module.');
      return;
    }

    try {
      setProcessing(true);
      setProcessingMessage('Processing sample...');

      const result = await api.voices.processSample(id, selectedSampleIdx, params);

      if (result.success) {
        // Reload voice to get updated metadata
        await loadVoice(id);
        // Force reload waveform by updating URL with cache buster
        setSampleUrl(`${api.voices.getSampleUrl(voice.id, voice.samples[selectedSampleIdx])}?t=${Date.now()}`);
        setProcessingMessage('Sample processed successfully!');
        setTimeout(() => setProcessingMessage(''), 3000);
      }
    } catch (e) {
      console.error(e);
      alert('Processing failed: ' + (e as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const handleApplyToAll = async () => {
    if (!voice || !id) return;

    const params = buildProcessingParams();

    if (!params.noise_reduction && !params.eq && !params.levels) {
      alert('No processing enabled. Enable at least one processing module.');
      return;
    }

    try {
      setProcessing(true);
      setProcessingMessage('Processing all samples...');

      const job = await api.voices.processAllSamples(id, params);

      // TODO: Connect to job stream to track progress
      // For now, poll or just wait
      setProcessingMessage(`Batch processing started (Job: ${job.id})`);

      // Reload voice after a delay
      setTimeout(async () => {
        await loadVoice(id);
        setProcessingMessage('Batch processing complete!');
        setTimeout(() => setProcessingMessage(''), 3000);
        setProcessing(false);
      }, 2000);

    } catch (e) {
      console.error(e);
      alert('Batch processing failed: ' + (e as Error).message);
      setProcessing(false);
    }
  };

  const handleRevertSample = async () => {
    if (!voice || !id) return;

    const meta = voice.sampleMetadata?.[selectedSampleIdx];
    if (!meta?.hasBackup) {
      alert('No backup available for this sample.');
      return;
    }

    try {
      setProcessing(true);
      setProcessingMessage('Reverting to original...');

      await api.voices.revertSample(id, selectedSampleIdx);

      // Reload voice
      await loadVoice(id);
      // Force reload waveform
      setSampleUrl(`${api.voices.getSampleUrl(voice.id, voice.samples[selectedSampleIdx])}?t=${Date.now()}`);
      setProcessingMessage('Reverted to original!');
      setTimeout(() => setProcessingMessage(''), 3000);
    } catch (e) {
      console.error(e);
      alert('Revert failed: ' + (e as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!voice) {
    return null;
  }

  const currentSampleMeta = voice.sampleMetadata?.[selectedSampleIdx];

  return (
    <div className="p-8 space-y-6 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/voices">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft size={18} />
            Back to Voices
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-normal text-on-background">
            Voice Editor: <span className="text-primary">{voice.name}</span>
          </h1>
        </div>
        <Button variant="primary" onClick={() => navigate('/voices')}>
          Save & Exit
        </Button>
      </div>

      {/* Global Presets */}
      <Card className="p-4">
        <PresetSelector
          label="GLOBAL PRESETS:"
          presets={GLOBAL_PRESETS}
          selectedId={globalPresetId}
          onSelect={handleGlobalPresetSelect}
          size="md"
        />
      </Card>

      {/* Sample Selector Tabs */}
      <div className="flex items-center gap-2 border-b border-outline-variant pb-2">
        {voice.samples.map((sample, idx) => {
          const meta = voice.sampleMetadata?.[idx];
          return (
            <button
              key={sample}
              onClick={() => setSelectedSampleIdx(idx)}
              className={`px-4 py-2 rounded-t-lg text-sm font-medium transition-colors relative ${
                selectedSampleIdx === idx
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {sample}
              {meta?.processed && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-tertiary rounded-full" title="Processed" />
              )}
            </button>
          );
        })}
        <Button variant="ghost" size="sm" className="text-primary">
          + Add Sample
        </Button>
      </div>

      {/* Waveform Display */}
      <Card className="p-6">
        {sampleUrl ? (
          <WaveformEditor
            url={sampleUrl}
            isBypassed={isBypassed}
            onBypassChange={setIsBypassed}
            useTonePlayback={true}
          />
        ) : (
          <div className="h-32 bg-surface-container rounded-xl flex items-center justify-center">
            <span className="text-on-surface-variant">No sample selected</span>
          </div>
        )}

        {/* Sample info and revert button */}
        {currentSampleMeta && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-outline-variant">
            <div className="text-sm text-on-surface-variant">
              {currentSampleMeta.duration && (
                <span>Duration: {currentSampleMeta.duration.toFixed(2)}s</span>
              )}
              {currentSampleMeta.processed && (
                <span className="ml-4 text-tertiary">• Processed</span>
              )}
            </div>
            {currentSampleMeta.hasBackup && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRevertSample}
                disabled={processing}
                className="gap-2"
              >
                <RotateCcw size={14} />
                Revert to Original
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Processing Modules */}
      <div className="space-y-4">
        <NoiseReductionModule
          params={noiseParams}
          onChange={(params) => {
            setNoiseParams(params);
            setGlobalPresetId(null);
          }}
          selectedPresetId={noisePresetId}
          onPresetChange={setNoisePresetId}
        />

        <EqualizerModule
          params={eqParams}
          onChange={(params) => {
            setEqParams(params);
            setGlobalPresetId(null);
          }}
          selectedPresetId={eqPresetId}
          onPresetChange={setEqPresetId}
        />

        <LevelsModule
          params={levelsParams}
          onChange={(params) => {
            setLevelsParams(params);
            setGlobalPresetId(null);
          }}
          selectedPresetId={levelsPresetId}
          onPresetChange={setLevelsPresetId}
        />
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between pt-4 border-t border-outline-variant">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/voices')}>
            Discard Changes
          </Button>
          {processingMessage && (
            <span className="text-sm text-on-surface-variant flex items-center gap-2">
              {processing && <Loader2 size={14} className="animate-spin" />}
              {processingMessage}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setIsBypassed(!isBypassed)}>
            {isBypassed ? 'Enable Preview' : 'Preview Live'}
          </Button>
          <Button
            variant="secondary"
            onClick={handleApplyToSample}
            disabled={processing}
          >
            {processing ? 'Processing...' : 'Apply to Sample'}
          </Button>
          <Button
            variant="secondary"
            onClick={handleApplyToAll}
            disabled={processing}
          >
            Apply to All
          </Button>
          <Button variant="primary" onClick={() => navigate('/voices')}>
            Save & Exit
          </Button>
        </div>
      </div>
    </div>
  );
};

// Wrapper component that provides the audio preview context
export const VoiceEditor = () => {
  return (
    <AudioPreviewProvider>
      <VoiceEditorContent />
    </AudioPreviewProvider>
  );
};
