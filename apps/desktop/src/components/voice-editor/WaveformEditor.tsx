import { useRef, useState, useEffect, useCallback } from 'react';
import { Waveform, WaveformHandle, WaveformRegion, Button, LevelMeter } from '@keimai/ui';
import { Play, Pause, SkipBack, Volume2, VolumeX } from 'lucide-react';
import { useAudioPreview } from '../../contexts/AudioPreviewContext';

interface WaveformEditorProps {
  url: string;
  className?: string;
  enableRegions?: boolean;
  regions?: WaveformRegion[];
  onRegionCreate?: (region: WaveformRegion) => void;
  onRegionUpdate?: (region: WaveformRegion) => void;
  isBypassed?: boolean;
  onBypassChange?: (bypassed: boolean) => void;
  /** Use Tone.js for playback with real-time effects */
  useTonePlayback?: boolean;
}

export const WaveformEditor = ({
  url,
  className = '',
  enableRegions = false,
  regions = [],
  onRegionCreate,
  onRegionUpdate,
  isBypassed = false,
  onBypassChange,
  useTonePlayback = true,
}: WaveformEditorProps) => {
  const waveformRef = useRef<WaveformHandle>(null);
  const audioPreview = useAudioPreview();

  // Local state for wavesurfer fallback mode
  const [localIsPlaying, setLocalIsPlaying] = useState(false);
  const [localCurrentTime, setLocalCurrentTime] = useState(0);
  const [localDuration, setLocalDuration] = useState(0);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [audioLevel, setAudioLevel] = useState(-60);

  // Determine which state to use
  const isPlaying = useTonePlayback ? audioPreview.state.isPlaying : localIsPlaying;
  const currentTime = useTonePlayback ? audioPreview.state.currentTime : localCurrentTime;
  const duration = useTonePlayback ? audioPreview.state.duration : localDuration;
  const isLoading = useTonePlayback ? audioPreview.state.isLoading : false;

  // Load audio when URL changes
  useEffect(() => {
    if (url && useTonePlayback) {
      audioPreview.loadAudio(url).catch(console.error);
    }
  }, [url, useTonePlayback]);

  // Sync bypass state with context
  useEffect(() => {
    if (useTonePlayback) {
      audioPreview.setBypassed(isBypassed);
    }
  }, [isBypassed, useTonePlayback]);

  // Simulate audio level (in a real implementation, this would come from Tone.js meter)
  useEffect(() => {
    if (!isPlaying) {
      setAudioLevel(-60);
      return;
    }

    // Simple simulation - in production use Tone.Meter
    const interval = setInterval(() => {
      const baseLevel = -20;
      const variation = Math.random() * 15 - 7.5;
      setAudioLevel(baseLevel + variation);
    }, 50);

    return () => clearInterval(interval);
  }, [isPlaying]);

  const handleWaveformReady = useCallback((dur: number) => {
    setLocalDuration(dur);
    setLocalCurrentTime(0);
  }, []);

  const handleWaveformTimeUpdate = useCallback((time: number) => {
    setLocalCurrentTime(time);
  }, []);

  const handleWaveformPlay = useCallback(() => {
    setLocalIsPlaying(true);
  }, []);

  const handleWaveformPause = useCallback(() => {
    setLocalIsPlaying(false);
  }, []);

  const handleWaveformFinish = useCallback(() => {
    setLocalIsPlaying(false);
    setLocalCurrentTime(localDuration);
  }, [localDuration]);

  const togglePlayPause = async () => {
    if (useTonePlayback) {
      if (isPlaying) {
        audioPreview.pause();
      } else {
        await audioPreview.play();
      }
    } else {
      if (isPlaying) {
        waveformRef.current?.pause();
      } else {
        waveformRef.current?.play();
      }
    }
  };

  const handleStop = () => {
    if (useTonePlayback) {
      audioPreview.stop();
    } else {
      waveformRef.current?.stop();
      setLocalCurrentTime(0);
      setLocalIsPlaying(false);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);

    if (useTonePlayback) {
      audioPreview.setVolume(isMuted ? 0 : newVolume);
    } else {
      waveformRef.current?.setVolume(isMuted ? 0 : newVolume);
    }
  };

  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);

    if (useTonePlayback) {
      audioPreview.setVolume(newMuted ? 0 : volume);
    } else {
      waveformRef.current?.setVolume(newMuted ? 0 : volume);
    }
  };

  // Handle waveform click for seeking (when using Tone.js playback)
  const handleWaveformSeek = useCallback((progress: number) => {
    if (useTonePlayback && audioPreview.state.duration > 0) {
      const time = progress * audioPreview.state.duration;
      audioPreview.seek(time);
    }
  }, [useTonePlayback, audioPreview]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate progress for visual indicator
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Waveform Display */}
      <div className="bg-surface-container rounded-xl p-4 relative">
        {/* Visual-only waveform when using Tone.js */}
        <Waveform
          ref={waveformRef}
          url={url}
          height={100}
          enableRegions={enableRegions}
          regions={regions}
          onReady={handleWaveformReady}
          onPlay={handleWaveformPlay}
          onPause={handleWaveformPause}
          onFinish={handleWaveformFinish}
          onTimeUpdate={handleWaveformTimeUpdate}
          onSeek={handleWaveformSeek}
          onRegionCreate={onRegionCreate}
          onRegionUpdate={onRegionUpdate}
          className="w-full"
        />

        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/50 rounded-xl">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        )}

        {/* Custom progress indicator for Tone.js mode */}
        {useTonePlayback && duration > 0 && (
          <div
            className="absolute top-4 bottom-4 w-0.5 bg-on-surface pointer-events-none transition-all"
            style={{ left: `calc(${progress}% + 1rem)`, maxWidth: 'calc(100% - 2rem)' }}
          />
        )}
      </div>

      {/* Playback Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleStop}
            className="p-2"
            title="Stop"
          >
            <SkipBack size={18} />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={togglePlayPause}
            className="gap-2 min-w-[100px]"
            disabled={isLoading}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            {isPlaying ? 'Pause' : 'Play'}
          </Button>
          <span className="text-sm text-on-surface-variant font-mono ml-2">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          {/* Level Meter */}
          {useTonePlayback && (
            <div className="ml-4 w-24">
              <LevelMeter
                level={isPlaying ? audioLevel : -60}
                orientation="horizontal"
                size={6}
                showPeak={true}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Volume Control */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="p-1 text-on-surface-variant hover:text-on-surface transition-colors"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={handleVolumeChange}
              className="w-24 h-2 bg-surface-container-high rounded-full appearance-none cursor-pointer
                [&::-webkit-slider-thumb]:appearance-none
                [&::-webkit-slider-thumb]:w-3
                [&::-webkit-slider-thumb]:h-3
                [&::-webkit-slider-thumb]:rounded-full
                [&::-webkit-slider-thumb]:bg-primary
                [&::-webkit-slider-thumb]:cursor-pointer"
              style={{
                background: `linear-gradient(to right, var(--color-primary) 0%, var(--color-primary) ${volume * 100}%, var(--color-surface-container-high) ${volume * 100}%, var(--color-surface-container-high) 100%)`,
              }}
            />
          </div>

          {/* Bypass Toggle */}
          {onBypassChange && (
            <Button
              variant={isBypassed ? 'primary' : 'outline'}
              size="sm"
              onClick={() => onBypassChange(!isBypassed)}
            >
              Bypass: {isBypassed ? 'On' : 'Off'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

WaveformEditor.displayName = 'WaveformEditor';
