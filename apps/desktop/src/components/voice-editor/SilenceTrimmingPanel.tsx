import { useState, useCallback } from 'react';
import { api } from '../../api/client';
import { Button, Card, ParameterSlider } from '@keimai/ui';
import { Scissors, Search, Loader2, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface SilenceRegion {
  start: number;
  end: number;
}

interface SilenceTrimmingPanelProps {
  voiceId: string;
  sampleIdx: number;
  onTrimComplete?: () => void;
  onRegionsDetected?: (regions: SilenceRegion[]) => void;
  className?: string;
}

export const SilenceTrimmingPanel = ({
  voiceId,
  sampleIdx,
  onTrimComplete,
  onRegionsDetected,
  className = '',
}: SilenceTrimmingPanelProps) => {
  const toast = useToast();

  // Detection parameters
  const [thresholdDb, setThresholdDb] = useState(-40);
  const [minSilenceMs, setMinSilenceMs] = useState(200);
  const [paddingMs, setPaddingMs] = useState(50);

  // State
  const [detecting, setDetecting] = useState(false);
  const [trimming, setTrimming] = useState(false);
  const [detectedRegions, setDetectedRegions] = useState<SilenceRegion[]>([]);

  const handleDetectSilence = useCallback(async () => {
    try {
      setDetecting(true);
      const result = await api.voices.detectSilence(voiceId, sampleIdx, {
        threshold_db: thresholdDb,
        min_silence_ms: minSilenceMs,
        padding_ms: paddingMs,
      });

      if (result.success) {
        setDetectedRegions(result.regions);
        onRegionsDetected?.(result.regions);

        if (result.regions.length === 0) {
          toast.info('No silence regions detected with current settings');
        } else {
          toast.success(`Found ${result.regions.length} silence region(s)`);
        }
      }
    } catch (e) {
      console.error('Detection failed:', e);
      toast.error('Failed to detect silence: ' + (e as Error).message);
    } finally {
      setDetecting(false);
    }
  }, [voiceId, sampleIdx, thresholdDb, minSilenceMs, paddingMs, onRegionsDetected, toast]);

  const handleTrimSilence = useCallback(async () => {
    try {
      setTrimming(true);
      const result = await api.voices.trimSilence(voiceId, sampleIdx, {
        threshold_db: thresholdDb,
        min_silence_ms: minSilenceMs,
        padding_ms: paddingMs,
      });

      if (result.success) {
        toast.success(
          `Trimmed ${result.trimmed_start.toFixed(2)}s from start, ${result.trimmed_end.toFixed(2)}s from end`
        );
        setDetectedRegions([]);
        onRegionsDetected?.([]);
        onTrimComplete?.();
      }
    } catch (e) {
      console.error('Trim failed:', e);
      toast.error('Failed to trim silence: ' + (e as Error).message);
    } finally {
      setTrimming(false);
    }
  }, [voiceId, sampleIdx, thresholdDb, minSilenceMs, paddingMs, onTrimComplete, onRegionsDetected, toast]);

  const clearRegions = useCallback(() => {
    setDetectedRegions([]);
    onRegionsDetected?.([]);
  }, [onRegionsDetected]);

  const formatDuration = (seconds: number): string => {
    return `${seconds.toFixed(2)}s`;
  };

  const totalSilenceDuration = detectedRegions.reduce(
    (sum, r) => sum + (r.end - r.start),
    0
  );

  return (
    <Card className={`p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-on-surface-variant flex items-center gap-2">
          <Scissors size={16} />
          SILENCE TRIMMING
        </h3>
        {detectedRegions.length > 0 && (
          <button
            onClick={clearRegions}
            className="text-xs text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Parameters */}
      <div className="space-y-4 mb-4">
        <ParameterSlider
          label="Threshold"
          value={thresholdDb}
          onChange={setThresholdDb}
          min={-60}
          max={-20}
          step={1}
          unit="dB"
        />
        <div className="grid grid-cols-2 gap-4">
          <ParameterSlider
            label="Min Duration"
            value={minSilenceMs}
            onChange={setMinSilenceMs}
            min={50}
            max={1000}
            step={50}
            unit="ms"
          />
          <ParameterSlider
            label="Padding"
            value={paddingMs}
            onChange={setPaddingMs}
            min={0}
            max={200}
            step={10}
            unit="ms"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleDetectSilence}
          disabled={detecting || trimming}
          className="gap-2 flex-1"
        >
          {detecting ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Search size={14} />
          )}
          Detect Silence
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={handleTrimSilence}
          disabled={detecting || trimming}
          className="gap-2 flex-1"
        >
          {trimming ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Trash2 size={14} />
          )}
          Trim
        </Button>
      </div>

      {/* Detected regions info */}
      {detectedRegions.length > 0 && (
        <div className="mt-4 pt-4 border-t border-outline-variant">
          <div className="text-sm text-on-surface-variant mb-2">
            Found {detectedRegions.length} region(s) totaling {formatDuration(totalSilenceDuration)} of silence
          </div>
          <div className="max-h-24 overflow-y-auto space-y-1">
            {detectedRegions.map((region, idx) => (
              <div
                key={idx}
                className="text-xs font-mono text-on-surface-variant bg-surface-container px-2 py-1 rounded"
              >
                {formatDuration(region.start)} → {formatDuration(region.end)}{' '}
                <span className="text-on-surface-variant/60">
                  ({formatDuration(region.end - region.start)})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};

SilenceTrimmingPanel.displayName = 'SilenceTrimmingPanel';
