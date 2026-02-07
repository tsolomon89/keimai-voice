import { useEffect, useState } from 'react';
import { api, AudioAnalysis } from '../../api/client';
import { Loader2, Activity, Volume2, Radio, Clock } from 'lucide-react';

interface AudioAnalysisPanelProps {
  voiceId: string;
  sampleIdx: number;
  className?: string;
}

interface MetricBarProps {
  label: string;
  value: number | null | undefined;
  unit: string;
  min: number;
  max: number;
  warningThreshold?: number;
  dangerThreshold?: number;
  icon: React.ReactNode;
}

const MetricBar = ({
  label,
  value,
  unit,
  min,
  max,
  warningThreshold,
  dangerThreshold,
  icon,
}: MetricBarProps) => {
  if (value === null || value === undefined) {
    return (
      <div className="flex items-center gap-3">
        <div className="text-on-surface-variant">{icon}</div>
        <div className="flex-1">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-on-surface-variant">{label}</span>
            <span className="text-on-surface-variant">--</span>
          </div>
          <div className="h-2 bg-surface-container-high rounded-full" />
        </div>
      </div>
    );
  }

  // Normalize value to 0-100%
  const clampedValue = Math.max(min, Math.min(max, value));
  const percent = ((clampedValue - min) / (max - min)) * 100;

  // Determine color based on thresholds
  let barColor = 'bg-primary';
  if (dangerThreshold !== undefined && value >= dangerThreshold) {
    barColor = 'bg-error';
  } else if (warningThreshold !== undefined && value >= warningThreshold) {
    barColor = 'bg-warning';
  }

  return (
    <div className="flex items-center gap-3">
      <div className="text-on-surface-variant">{icon}</div>
      <div className="flex-1">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-on-surface-variant">{label}</span>
          <span className="font-mono text-on-surface">
            {value.toFixed(1)} {unit}
          </span>
        </div>
        <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
          <div
            className={`h-full ${barColor} transition-all duration-300 rounded-full`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export const AudioAnalysisPanel = ({
  voiceId,
  sampleIdx,
  className = '',
}: AudioAnalysisPanelProps) => {
  const [analysis, setAnalysis] = useState<AudioAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await api.voices.analyzeSample(voiceId, sampleIdx);
        setAnalysis(result);
      } catch (e) {
        console.error('Analysis failed:', e);
        setError('Failed to analyze audio');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalysis();
  }, [voiceId, sampleIdx]);

  if (loading) {
    return (
      <div className={`flex items-center justify-center p-4 ${className}`}>
        <Loader2 size={20} className="animate-spin text-on-surface-variant" />
        <span className="ml-2 text-sm text-on-surface-variant">Analyzing audio...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`p-4 text-sm text-error ${className}`}>
        {error}
      </div>
    );
  }

  if (!analysis || !analysis.success) {
    return null;
  }

  const formatDuration = (seconds: number | undefined): string => {
    if (!seconds) return '--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`grid grid-cols-2 gap-4 ${className}`}>
      <MetricBar
        label="Peak Level"
        value={analysis.peak_db}
        unit="dB"
        min={-60}
        max={0}
        warningThreshold={-3}
        dangerThreshold={-0.5}
        icon={<Activity size={16} />}
      />
      <MetricBar
        label="RMS Level"
        value={analysis.rms_db}
        unit="dB"
        min={-60}
        max={0}
        warningThreshold={-6}
        dangerThreshold={-3}
        icon={<Volume2 size={16} />}
      />
      <MetricBar
        label="Loudness"
        value={analysis.lufs}
        unit="LUFS"
        min={-40}
        max={0}
        warningThreshold={-10}
        dangerThreshold={-5}
        icon={<Radio size={16} />}
      />
      <div className="flex items-center gap-3">
        <div className="text-on-surface-variant">
          <Clock size={16} />
        </div>
        <div className="flex-1">
          <div className="flex justify-between text-sm">
            <span className="text-on-surface-variant">Duration</span>
            <span className="font-mono text-on-surface">
              {formatDuration(analysis.duration)}
            </span>
          </div>
          {analysis.sample_rate && (
            <div className="text-xs text-on-surface-variant mt-1">
              {(analysis.sample_rate / 1000).toFixed(1)} kHz
              {analysis.samples && ` • ${(analysis.samples / 1000).toFixed(0)}k samples`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

AudioAnalysisPanel.displayName = 'AudioAnalysisPanel';
