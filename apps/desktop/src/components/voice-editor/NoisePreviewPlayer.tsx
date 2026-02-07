import { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@keimai/ui';
import { Play, Pause, Loader2, Volume2 } from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../../contexts/ToastContext';
import * as Tone from 'tone';

interface NoisePreviewPlayerProps {
  voiceId: string;
  sampleIdx: number;
  noiseParams: {
    strength: number;
    spectralFloor?: number;
    propDecrease?: number;
    fftSize?: number;
  };
  className?: string;
}

export const NoisePreviewPlayer = ({
  voiceId,
  sampleIdx,
  noiseParams,
  className = '',
}: NoisePreviewPlayerProps) => {
  const toast = useToast();
  const playerRef = useRef<Tone.Player | null>(null);

  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (playerRef.current) {
        playerRef.current.stop();
        playerRef.current.dispose();
      }
    };
  }, []);

  const generatePreview = useCallback(async () => {
    try {
      setLoading(true);
      const result = await api.voices.previewNoise(voiceId, sampleIdx, {
        strength: noiseParams.strength,
        spectral_floor: noiseParams.spectralFloor,
        prop_decrease: noiseParams.propDecrease,
        n_fft: noiseParams.fftSize,
      });

      if (result.success) {
        setPreviewUrl(result.preview_url);
        setDuration(result.duration);

        // Load into Tone.js player
        if (playerRef.current) {
          playerRef.current.dispose();
        }

        playerRef.current = new Tone.Player(result.preview_url).toDestination();
        await playerRef.current.load(result.preview_url);

        toast.success(`Preview ready (${result.duration.toFixed(1)}s)`);
      }
    } catch (e) {
      console.error('Preview generation failed:', e);
      toast.error('Failed to generate preview: ' + (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [voiceId, sampleIdx, noiseParams, toast]);

  const togglePlayback = useCallback(async () => {
    if (!playerRef.current?.loaded) {
      toast.warning('Generate a preview first');
      return;
    }

    if (Tone.context.state !== 'running') {
      await Tone.start();
    }

    if (isPlaying) {
      playerRef.current.stop();
      setIsPlaying(false);
    } else {
      playerRef.current.start();
      setIsPlaying(true);

      // Auto-stop when finished
      setTimeout(() => {
        setIsPlaying(false);
      }, duration * 1000);
    }
  }, [isPlaying, duration, toast]);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Button
        variant="outline"
        size="sm"
        onClick={generatePreview}
        disabled={loading}
        className="gap-2"
        title="Generate a quick preview (first 5 seconds)"
      >
        {loading ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Volume2 size={14} />
        )}
        {loading ? 'Generating...' : 'Preview'}
      </Button>

      {previewUrl && (
        <Button
          variant="ghost"
          size="sm"
          onClick={togglePlayback}
          disabled={loading || !playerRef.current?.loaded}
          className="gap-2"
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          {isPlaying ? 'Stop' : 'Play'}
        </Button>
      )}

      {duration > 0 && (
        <span className="text-xs text-on-surface-variant">
          {duration.toFixed(1)}s preview
        </span>
      )}
    </div>
  );
};

NoisePreviewPlayer.displayName = 'NoisePreviewPlayer';
