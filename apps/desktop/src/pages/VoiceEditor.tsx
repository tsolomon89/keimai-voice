import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api, VoiceWithMetadata, ProcessingParams } from '../api/client';
import { Button, Card, PresetSelector, Preset, FileUploader } from '@keimai/ui';
import { ArrowLeft, RotateCcw, Loader2, X, Plus, Download, Undo2, Redo2, Save, GitCompare } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { useHistory } from '../hooks/useHistory';
import { usePresets, CustomPreset } from '../hooks/usePresets';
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
import { AudioAnalysisPanel } from '../components/voice-editor/AudioAnalysisPanel';
import { SilenceTrimmingPanel } from '../components/voice-editor/SilenceTrimmingPanel';
import { NoisePreviewPlayer } from '../components/voice-editor/NoisePreviewPlayer';
import { CompareView } from '../components/voice-editor/CompareView';
import { JobProgressModal } from '../components/voice-editor/JobProgressModal';
import { AudioPreviewProvider, useAudioPreview } from '../contexts/AudioPreviewContext';
import { Job } from '@keimai/shared';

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
  const toast = useToast();

  // Voice data
  const [voice, setVoice] = useState<VoiceWithMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSampleIdx, setSelectedSampleIdx] = useState(0);

  // Playback state
  const [isBypassed, setIsBypassed] = useState(false);

  // Processing state
  const [processing, setProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');

  // Add sample modal state
  const [showAddSampleModal, setShowAddSampleModal] = useState(false);
  const [addingSample, setAddingSample] = useState(false);

  // Export state
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<'wav' | 'mp3' | 'flac'>('wav');

  // Compare view state
  const [showCompareView, setShowCompareView] = useState(false);

  // Job progress modal state
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  // Custom presets
  const { presets: customPresets, savePreset, deletePreset } = usePresets();
  const [showSavePresetModal, setShowSavePresetModal] = useState(false);
  const [presetName, setPresetName] = useState('');

  // Combined state for history tracking
  interface ProcessingState {
    noise: NoiseReductionParams;
    eq: EqualizerParams;
    levels: LevelsParams;
  }

  const initialState: ProcessingState = useMemo(() => ({
    noise: DEFAULT_NOISE_REDUCTION_PARAMS,
    eq: DEFAULT_EQ_PARAMS,
    levels: DEFAULT_LEVELS_PARAMS,
  }), []);

  const {
    state: processingState,
    set: setProcessingState,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useHistory(initialState, { maxHistory: 50, debounceMs: 500 });

  // Destructure for convenience
  const noiseParams = processingState.noise;
  const eqParams = processingState.eq;
  const levelsParams = processingState.levels;

  // Helper to update individual param groups
  const setNoiseParams = useCallback((params: NoiseReductionParams) => {
    setProcessingState({ ...processingState, noise: params });
  }, [processingState, setProcessingState]);

  const setEqParams = useCallback((params: EqualizerParams) => {
    setProcessingState({ ...processingState, eq: params });
  }, [processingState, setProcessingState]);

  const setLevelsParams = useCallback((params: LevelsParams) => {
    setProcessingState({ ...processingState, levels: params });
  }, [processingState, setProcessingState]);

  // Preset selections
  const [globalPresetId, setGlobalPresetId] = useState<string | null>(null);
  const [noisePresetId, setNoisePresetId] = useState<string | null>(null);
  const [eqPresetId, setEqPresetId] = useState<string | null>(null);
  const [levelsPresetId, setLevelsPresetId] = useState<string | null>(null);

  // Sample URL for waveform
  const [sampleUrl, setSampleUrl] = useState<string>('');

  // Debounced params for smoother audio preview updates (300ms delay)
  const debouncedEqParams = useDebounce(eqParams, 300);
  const debouncedLevelsParams = useDebounce(levelsParams, 300);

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

  // Sync EQ params to audio preview for real-time preview (debounced)
  useEffect(() => {
    audioPreview.updateSettings({
      eqEnabled: debouncedEqParams.enabled,
      eqBands: debouncedEqParams.bands.map(b => ({
        frequency: b.frequency,
        gain: b.gain,
        q: b.q,
        type: b.type,
      })),
    });
  }, [debouncedEqParams]);

  // Sync levels/compression params to audio preview for real-time preview (debounced)
  useEffect(() => {
    audioPreview.updateSettings({
      compressorEnabled: debouncedLevelsParams.enabled && debouncedLevelsParams.compressionEnabled,
      threshold: debouncedLevelsParams.threshold,
      ratio: debouncedLevelsParams.ratio,
      attack: debouncedLevelsParams.attack / 1000, // Convert ms to seconds
      release: debouncedLevelsParams.release / 1000,
      knee: debouncedLevelsParams.knee,
      limiterEnabled: debouncedLevelsParams.enabled && debouncedLevelsParams.limiterEnabled,
      limiterCeiling: debouncedLevelsParams.limiterCeiling,
    });
  }, [debouncedLevelsParams]);

  const loadVoice = async (voiceId: string) => {
    try {
      setLoading(true);
      const voiceData = await api.voices.get(voiceId);
      setVoice(voiceData);
    } catch (e) {
      console.error(e);
      toast.error('Failed to load voice');
      navigate('/voices');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSample = async (file: File) => {
    if (!id) return;

    try {
      setAddingSample(true);
      await api.voices.addSample(id, file);
      toast.success(`Added sample: ${file.name}`);
      setShowAddSampleModal(false);
      // Reload voice to get updated sample list
      await loadVoice(id);
      // Select the newly added sample (last one)
      if (voice) {
        setSelectedSampleIdx(voice.samples.length);
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to add sample: ' + (e as Error).message);
    } finally {
      setAddingSample(false);
    }
  };

  const handleExport = () => {
    if (!id || !voice) return;

    const exportUrl = api.voices.exportSample(id, selectedSampleIdx, exportFormat);
    const filename = voice.samples[selectedSampleIdx]?.replace(/\.[^.]+$/, `.${exportFormat}`) || `sample.${exportFormat}`;

    // Create a temporary link and trigger download
    const link = document.createElement('a');
    link.href = exportUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setShowExportModal(false);
    toast.success(`Exporting ${filename}`);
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
      toast.warning('No processing enabled. Enable at least one processing module.');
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
      toast.error('Processing failed: ' + (e as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const handleApplyToAll = async () => {
    if (!voice || !id) return;

    const params = buildProcessingParams();

    if (!params.noise_reduction && !params.eq && !params.levels) {
      toast.warning('No processing enabled. Enable at least one processing module.');
      return;
    }

    try {
      setProcessing(true);
      setProcessingMessage('Starting batch processing...');

      const job = await api.voices.processAllSamples(id, params);

      // Show progress modal with WebSocket updates
      setActiveJob(job);

    } catch (e) {
      console.error(e);
      toast.error('Batch processing failed: ' + (e as Error).message);
      setProcessing(false);
    }
  };

  const handleJobComplete = async () => {
    if (id) {
      await loadVoice(id);
      toast.success('Batch processing complete!');
    }
    setActiveJob(null);
    setProcessing(false);
    setProcessingMessage('');
  };

  const handleJobClose = () => {
    setActiveJob(null);
    setProcessing(false);
    setProcessingMessage('');
  };

  const handleRevertSample = async () => {
    if (!voice || !id) return;

    const meta = voice.sampleMetadata?.[selectedSampleIdx];
    if (!meta?.hasBackup) {
      toast.warning('No backup available for this sample.');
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
      toast.error('Revert failed: ' + (e as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  // Custom preset handlers
  const handleSavePreset = () => {
    if (!presetName.trim()) {
      toast.warning('Please enter a preset name');
      return;
    }

    savePreset(presetName.trim(), {
      noise: noiseParams,
      eq: eqParams,
      levels: levelsParams,
    });

    toast.success(`Preset "${presetName}" saved`);
    setPresetName('');
    setShowSavePresetModal(false);
  };

  const handleLoadPreset = (preset: CustomPreset) => {
    setProcessingState({
      noise: preset.noise,
      eq: preset.eq,
      levels: preset.levels,
    });
    setNoisePresetId(null);
    setEqPresetId(null);
    setLevelsPresetId(null);
    setGlobalPresetId(null);
    toast.success(`Loaded preset "${preset.name}"`);
  };

  const handleDeletePreset = (preset: CustomPreset) => {
    deletePreset(preset.id);
    toast.info(`Deleted preset "${preset.name}"`);
  };

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if focused on an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo) undo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        if (canRedo) redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, undo, redo]);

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
        {/* Undo/Redo Buttons */}
        <div className="flex items-center gap-1 border-r border-outline-variant pr-4 mr-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={undo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="px-2"
          >
            <Undo2 size={18} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={redo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="px-2"
          >
            <Redo2 size={18} />
          </Button>
        </div>
        <Button variant="primary" onClick={() => navigate('/voices')}>
          Save & Exit
        </Button>
      </div>

      {/* Global Presets */}
      <Card className="p-4 space-y-4">
        <PresetSelector
          label="GLOBAL PRESETS:"
          presets={GLOBAL_PRESETS}
          selectedId={globalPresetId}
          onSelect={handleGlobalPresetSelect}
          size="md"
        />

        {/* Custom Presets */}
        {customPresets.length > 0 && (
          <div className="pt-3 border-t border-outline-variant">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-medium text-on-surface-variant">CUSTOM PRESETS:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {customPresets.map((preset) => (
                <div key={preset.id} className="group relative">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleLoadPreset(preset)}
                    className="pr-8"
                  >
                    {preset.name}
                  </Button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePreset(preset);
                    }}
                    className="absolute right-1 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-error opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Delete preset"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Save Preset Button */}
        <div className="flex items-center gap-2 pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSavePresetModal(true)}
            className="gap-2"
          >
            <Save size={14} />
            Save Current as Preset
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowCompareView(true)}
            className="gap-2"
            disabled={!currentSampleMeta?.hasBackup}
            title={!currentSampleMeta?.hasBackup ? 'Process sample first to compare' : 'Compare before/after'}
          >
            <GitCompare size={14} />
            Compare Before/After
          </Button>
        </div>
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
        <Button
          variant="ghost"
          size="sm"
          className="text-primary gap-1"
          onClick={() => setShowAddSampleModal(true)}
        >
          <Plus size={14} />
          Add Sample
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
              {currentSampleMeta.processed && (
                <span className="text-tertiary">Processed</span>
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

      {/* Audio Analysis */}
      {voice && id && (
        <Card className="p-4">
          <h3 className="text-sm font-medium text-on-surface-variant mb-4">AUDIO ANALYSIS</h3>
          <AudioAnalysisPanel voiceId={id} sampleIdx={selectedSampleIdx} />
        </Card>
      )}

      {/* Silence Trimming */}
      {voice && id && (
        <SilenceTrimmingPanel
          voiceId={id}
          sampleIdx={selectedSampleIdx}
          onTrimComplete={() => loadVoice(id)}
        />
      )}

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

        {/* Noise Preview Player */}
        {id && noiseParams.enabled && (
          <div className="pl-4 -mt-2">
            <NoisePreviewPlayer
              voiceId={id}
              sampleIdx={selectedSampleIdx}
              noiseParams={{
                strength: noiseParams.strength,
                spectralFloor: noiseParams.spectralFloor,
                propDecrease: noiseParams.propDecrease,
                fftSize: noiseParams.fftSize,
              }}
            />
          </div>
        )}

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
            variant="outline"
            onClick={() => setShowExportModal(true)}
            className="gap-2"
          >
            <Download size={14} />
            Export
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

      {/* Add Sample Modal */}
      {showAddSampleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-on-surface">Add New Sample</h2>
              <button
                onClick={() => setShowAddSampleModal(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <FileUploader
              onFileSelect={handleAddSample}
              accept="audio/wav,audio/mp3,audio/ogg,audio/flac,.wav,.mp3,.ogg,.flac"
            />
            {addingSample && (
              <div className="flex items-center justify-center gap-2 text-on-surface-variant">
                <Loader2 size={16} className="animate-spin" />
                <span>Uploading...</span>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-on-surface">Export Sample</h2>
              <button
                onClick={() => setShowExportModal(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-on-surface-variant">Format</label>
              <div className="flex gap-2">
                {(['wav', 'mp3', 'flac'] as const).map((format) => (
                  <button
                    key={format}
                    onClick={() => setExportFormat(format)}
                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                      exportFormat === format
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                    }`}
                  >
                    {format.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="ghost"
                onClick={() => setShowExportModal(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleExport}
                className="flex-1 gap-2"
              >
                <Download size={14} />
                Export
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Save Preset Modal */}
      {showSavePresetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-on-surface">Save Preset</h2>
              <button
                onClick={() => setShowSavePresetModal(false)}
                className="p-1 text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-on-surface-variant">Preset Name</label>
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="My Custom Preset"
                className="w-full px-3 py-2 bg-surface-container border border-outline-variant rounded-lg text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSavePreset();
                  }
                }}
              />
              <p className="text-xs text-on-surface-variant">
                This will save your current noise, EQ, and levels settings.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowSavePresetModal(false);
                  setPresetName('');
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleSavePreset}
                disabled={!presetName.trim()}
                className="flex-1 gap-2"
              >
                <Save size={14} />
                Save
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Job Progress Modal */}
      {activeJob && (
        <JobProgressModal
          job={activeJob}
          title="Batch Processing"
          onClose={handleJobClose}
          onComplete={handleJobComplete}
        />
      )}

      {/* Compare View Modal */}
      {showCompareView && voice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <div className="w-full max-w-4xl p-4">
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium text-on-surface">Compare Before/After</h2>
                <button
                  onClick={() => setShowCompareView(false)}
                  className="p-1 text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <CompareView
                originalUrl={api.voices.getBackupUrl(voice.id, selectedSampleIdx)}
                processedUrl={sampleUrl}
              />
              <div className="flex justify-end">
                <Button variant="primary" onClick={() => setShowCompareView(false)}>
                  Close
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}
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
