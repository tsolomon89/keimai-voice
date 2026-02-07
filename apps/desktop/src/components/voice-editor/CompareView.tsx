import { useState, useRef, useEffect, useCallback } from 'react';
import { Waveform, WaveformHandle, Button } from '@keimai/ui';
import { Play, Pause, SkipBack, GitCompare, Eye, EyeOff } from 'lucide-react';

type ViewMode = 'original' | 'processed' | 'compare';

interface CompareViewProps {
  originalUrl: string;
  processedUrl: string;
  className?: string;
}

export const CompareView = ({
  originalUrl,
  processedUrl,
  className = '',
}: CompareViewProps) => {
  const originalRef = useRef<WaveformHandle>(null);
  const processedRef = useRef<WaveformHandle>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('compare');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Sync playback between waveforms
  const handlePlay = useCallback(() => {
    if (viewMode === 'original' || viewMode === 'compare') {
      originalRef.current?.play();
    }
    if (viewMode === 'processed' || viewMode === 'compare') {
      processedRef.current?.play();
    }
    setIsPlaying(true);
  }, [viewMode]);

  const handlePause = useCallback(() => {
    originalRef.current?.pause();
    processedRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const handleStop = useCallback(() => {
    originalRef.current?.stop();
    processedRef.current?.stop();
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  const togglePlayPause = useCallback(() => {
    if (isPlaying) {
      handlePause();
    } else {
      handlePlay();
    }
  }, [isPlaying, handlePlay, handlePause]);

  // Handle ready events
  const handleOriginalReady = useCallback((dur: number) => {
    setDuration(dur);
  }, []);

  const handleTimeUpdate = useCallback((time: number) => {
    setCurrentTime(time);
  }, []);

  const handleFinish = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(duration);
  }, [duration]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      switch (e.key) {
        case ' ':
          e.preventDefault();
          togglePlayPause();
          break;
        case 'Escape':
          e.preventDefault();
          handleStop();
          break;
        case '1':
          e.preventDefault();
          setViewMode('original');
          break;
        case '2':
          e.preventDefault();
          setViewMode('processed');
          break;
        case '3':
          e.preventDefault();
          setViewMode('compare');
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [togglePlayPause, handleStop]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* View Mode Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-on-surface-variant">View:</span>
          <div className="flex gap-1">
            {[
              { mode: 'original' as ViewMode, label: 'Original', key: '1' },
              { mode: 'processed' as ViewMode, label: 'Processed', key: '2' },
              { mode: 'compare' as ViewMode, label: 'Compare', key: '3' },
            ].map(({ mode, label, key }) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  viewMode === mode
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                }`}
                title={`Press ${key}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-on-surface-variant">
          <GitCompare size={14} />
          <span>Keys: 1/2/3 to switch views</span>
        </div>
      </div>

      {/* Waveforms */}
      <div className="space-y-2">
        {/* Original Waveform */}
        {(viewMode === 'original' || viewMode === 'compare') && (
          <div className="bg-surface-container rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-secondary" />
              <span className="text-xs text-on-surface-variant uppercase tracking-wide">Original</span>
            </div>
            <Waveform
              ref={originalRef}
              url={originalUrl}
              height={viewMode === 'compare' ? 60 : 100}
              waveColor="var(--color-secondary, #6b7280)"
              progressColor="var(--color-secondary-container, #9ca3af)"
              onReady={handleOriginalReady}
              onTimeUpdate={handleTimeUpdate}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onFinish={handleFinish}
              className="w-full"
            />
          </div>
        )}

        {/* Processed Waveform */}
        {(viewMode === 'processed' || viewMode === 'compare') && (
          <div className="bg-surface-container rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-xs text-on-surface-variant uppercase tracking-wide">Processed</span>
            </div>
            <Waveform
              ref={processedRef}
              url={processedUrl}
              height={viewMode === 'compare' ? 60 : 100}
              waveColor="var(--color-primary, #4f46e5)"
              progressColor="var(--color-primary-container, #818cf8)"
              onReady={viewMode === 'processed' ? handleOriginalReady : undefined}
              onTimeUpdate={viewMode === 'processed' ? handleTimeUpdate : undefined}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onFinish={handleFinish}
              className="w-full"
            />
          </div>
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
            title="Stop (Esc)"
          >
            <SkipBack size={18} />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={togglePlayPause}
            className="gap-2 min-w-[100px]"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            {isPlaying ? 'Pause' : 'Play'}
          </Button>
          <span className="text-sm text-on-surface-variant font-mono ml-2">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        <div className="text-xs text-on-surface-variant">
          {viewMode === 'compare' ? (
            <span className="flex items-center gap-1">
              <Eye size={12} /> Both playing simultaneously
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <EyeOff size={12} /> {viewMode === 'original' ? 'Processed' : 'Original'} hidden
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

CompareView.displayName = 'CompareView';
