import { useEffect, useRef, useCallback, useImperativeHandle, forwardRef } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin, { Region } from 'wavesurfer.js/dist/plugins/regions.js';

export interface WaveformRegion {
    id: string;
    start: number;
    end: number;
    color?: string;
    drag?: boolean;
    resize?: boolean;
}

export interface WaveformHandle {
    play: () => void;
    pause: () => void;
    stop: () => void;
    isPlaying: () => boolean;
    getDuration: () => number;
    getCurrentTime: () => number;
    seekTo: (progress: number) => void;
    setVolume: (volume: number) => void;
    setZoom: (pxPerSec: number) => void;
    getWaveSurfer: () => WaveSurfer | null;
    addRegion: (region: Omit<WaveformRegion, 'id'>) => string;
    clearRegions: () => void;
}

interface WaveformProps {
    url?: string;
    height?: number;
    className?: string;
    waveColor?: string;
    progressColor?: string;
    cursorColor?: string;
    enableRegions?: boolean;
    regions?: WaveformRegion[];
    onReady?: (duration: number) => void;
    onPlay?: () => void;
    onPause?: () => void;
    onFinish?: () => void;
    onTimeUpdate?: (currentTime: number) => void;
    onSeek?: (progress: number) => void;
    onRegionCreate?: (region: WaveformRegion) => void;
    onRegionUpdate?: (region: WaveformRegion) => void;
    onRegionClick?: (region: WaveformRegion) => void;
}

export const Waveform = forwardRef<WaveformHandle, WaveformProps>(({
    url,
    height = 80,
    className,
    waveColor = 'var(--color-primary, #4f46e5)',
    progressColor = 'var(--color-primary-container, #818cf8)',
    cursorColor = 'var(--color-on-surface, #ffffff)',
    enableRegions = false,
    regions = [],
    onReady,
    onPlay,
    onPause,
    onFinish,
    onTimeUpdate,
    onSeek,
    onRegionCreate,
    onRegionUpdate,
    onRegionClick,
}, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const wavesurfer = useRef<WaveSurfer | null>(null);
    const regionsPlugin = useRef<RegionsPlugin | null>(null);

    // Expose imperative handle for parent components
    useImperativeHandle(ref, () => ({
        play: async () => {
            // Resume AudioContext on user interaction (browser requirement)
            const ws = wavesurfer.current;
            if (ws) {
                // WaveSurfer 7.x uses getDecodedData internally but we need to ensure context is running
                // @ts-expect-error - accessing internal backend for AudioContext
                const audioCtx = ws.backend?.ac || ws.options?.audioContext;
                if (audioCtx?.state === 'suspended') {
                    await audioCtx.resume();
                }
                ws.play();
            }
        },
        pause: () => wavesurfer.current?.pause(),
        stop: () => {
            wavesurfer.current?.pause();
            wavesurfer.current?.seekTo(0);
        },
        isPlaying: () => wavesurfer.current?.isPlaying() ?? false,
        getDuration: () => wavesurfer.current?.getDuration() ?? 0,
        getCurrentTime: () => wavesurfer.current?.getCurrentTime() ?? 0,
        seekTo: (progress: number) => wavesurfer.current?.seekTo(progress),
        setVolume: (volume: number) => wavesurfer.current?.setVolume(volume),
        setZoom: (pxPerSec: number) => wavesurfer.current?.zoom(pxPerSec),
        getWaveSurfer: () => wavesurfer.current,
        addRegion: (region: Omit<WaveformRegion, 'id'>) => {
            if (regionsPlugin.current) {
                const r = regionsPlugin.current.addRegion({
                    start: region.start,
                    end: region.end,
                    color: region.color || 'rgba(79, 70, 229, 0.3)',
                    drag: region.drag ?? true,
                    resize: region.resize ?? true,
                });
                return r.id;
            }
            return '';
        },
        clearRegions: () => regionsPlugin.current?.clearRegions(),
    }));

    const mapRegionToWaveformRegion = useCallback((r: Region): WaveformRegion => ({
        id: r.id,
        start: r.start,
        end: r.end,
        color: r.color,
        drag: r.drag,
        resize: r.resize,
    }), []);

    useEffect(() => {
        if (!containerRef.current) return;

        const plugins: RegionsPlugin[] = [];

        if (enableRegions) {
            regionsPlugin.current = RegionsPlugin.create();
            plugins.push(regionsPlugin.current);
        }

        wavesurfer.current = WaveSurfer.create({
            container: containerRef.current,
            waveColor,
            progressColor,
            cursorColor,
            cursorWidth: 2,
            height,
            normalize: true,
            barWidth: 2,
            barGap: 1,
            barRadius: 2,
            plugins,
        });

        if (url) {
            wavesurfer.current.load(url).catch((err) => {
                // Ignore abort errors (happens during StrictMode remount)
                if (err.name !== 'AbortError') {
                    console.error('Waveform load error:', err);
                }
            });
        }

        // Event handlers
        wavesurfer.current.on('ready', () => {
            if (onReady && wavesurfer.current) {
                onReady(wavesurfer.current.getDuration());
            }

            // Add initial regions after ready
            if (enableRegions && regionsPlugin.current && regions.length > 0) {
                regions.forEach(region => {
                    regionsPlugin.current?.addRegion({
                        id: region.id,
                        start: region.start,
                        end: region.end,
                        color: region.color || 'rgba(79, 70, 229, 0.3)',
                        drag: region.drag ?? true,
                        resize: region.resize ?? true,
                    });
                });
            }
        });

        wavesurfer.current.on('play', () => onPlay?.());
        wavesurfer.current.on('pause', () => onPause?.());
        wavesurfer.current.on('finish', () => onFinish?.());
        wavesurfer.current.on('timeupdate', (time) => onTimeUpdate?.(time));
        wavesurfer.current.on('seeking', (progress) => onSeek?.(progress));

        // Region events
        if (enableRegions && regionsPlugin.current) {
            regionsPlugin.current.on('region-created', (r) => {
                onRegionCreate?.(mapRegionToWaveformRegion(r));
            });

            regionsPlugin.current.on('region-updated', (r) => {
                onRegionUpdate?.(mapRegionToWaveformRegion(r));
            });

            regionsPlugin.current.on('region-clicked', (r) => {
                onRegionClick?.(mapRegionToWaveformRegion(r));
            });
        }

        return () => {
            try {
                wavesurfer.current?.destroy();
            } catch (err) {
                // Ignore errors during cleanup (AbortError, etc.)
            }
        };
    }, [enableRegions]);

    // Handle URL changes
    useEffect(() => {
        if (url && wavesurfer.current) {
            wavesurfer.current.load(url).catch((err) => {
                // Ignore abort errors
                if (err.name !== 'AbortError') {
                    console.error('Waveform load error:', err);
                }
            });
        }
    }, [url]);

    return <div ref={containerRef} className={className} />;
});

Waveform.displayName = 'Waveform';
