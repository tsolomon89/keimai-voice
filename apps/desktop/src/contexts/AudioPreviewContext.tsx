import { createContext, useContext, useCallback, useRef, useState, useEffect, ReactNode } from 'react';
import * as Tone from 'tone';

// ==================== Types ====================

export interface EQBandSettings {
  frequency: number;
  gain: number;
  q: number;
  type: 'lowshelf' | 'peak' | 'highshelf';
}

export interface PreviewSettings {
  // EQ
  eqEnabled: boolean;
  eqBands: EQBandSettings[];

  // Compressor
  compressorEnabled: boolean;
  threshold: number;
  ratio: number;
  attack: number;
  release: number;
  knee: number;

  // Limiter
  limiterEnabled: boolean;
  limiterCeiling: number;

  // Master
  masterGain: number;
}

export const DEFAULT_PREVIEW_SETTINGS: PreviewSettings = {
  eqEnabled: false,
  eqBands: [
    { frequency: 80, gain: 0, q: 0.7, type: 'lowshelf' },
    { frequency: 300, gain: 0, q: 1.0, type: 'peak' },
    { frequency: 1000, gain: 0, q: 1.0, type: 'peak' },
    { frequency: 4000, gain: 0, q: 1.0, type: 'peak' },
    { frequency: 12000, gain: 0, q: 0.7, type: 'highshelf' },
  ],
  compressorEnabled: false,
  threshold: -20,
  ratio: 4,
  attack: 0.01,
  release: 0.1,
  knee: 6,
  limiterEnabled: false,
  limiterCeiling: -1,
  masterGain: 0,
};

interface AudioPreviewState {
  isInitialized: boolean;
  isPlaying: boolean;
  isBypassed: boolean;
  currentTime: number;
  duration: number;
  isLoading: boolean;
}

interface AudioPreviewContextValue {
  state: AudioPreviewState;
  settings: PreviewSettings;
  loadAudio: (url: string) => Promise<void>;
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  setBypassed: (bypassed: boolean) => void;
  updateSettings: (settings: Partial<PreviewSettings>) => void;
  updateEQBand: (index: number, band: Partial<EQBandSettings>) => void;
  getLevel: () => number;
}

// ==================== Context ====================

const AudioPreviewContext = createContext<AudioPreviewContextValue | null>(null);

export function useAudioPreview() {
  const context = useContext(AudioPreviewContext);
  if (!context) {
    throw new Error('useAudioPreview must be used within AudioPreviewProvider');
  }
  return context;
}

// ==================== Provider ====================

interface AudioPreviewProviderProps {
  children: ReactNode;
}

export function AudioPreviewProvider({ children }: AudioPreviewProviderProps) {
  const [state, setState] = useState<AudioPreviewState>({
    isInitialized: false,
    isPlaying: false,
    isBypassed: false,
    currentTime: 0,
    duration: 0,
    isLoading: false,
  });

  const [settings, setSettings] = useState<PreviewSettings>(DEFAULT_PREVIEW_SETTINGS);

  // Audio nodes refs
  const playerRef = useRef<Tone.Player | null>(null);
  const eqFiltersRef = useRef<Tone.BiquadFilter[]>([]);
  const compressorRef = useRef<Tone.Compressor | null>(null);
  const limiterRef = useRef<Tone.Limiter | null>(null);
  const gainRef = useRef<Tone.Gain | null>(null);
  const meterRef = useRef<Tone.Meter | null>(null);
  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  // Initialize audio nodes
  const initializeNodes = useCallback(() => {
    if (state.isInitialized) return;

    // Create player
    playerRef.current = new Tone.Player();

    // Create EQ bands
    eqFiltersRef.current = settings.eqBands.map((band) => {
      return new Tone.BiquadFilter({
        frequency: band.frequency,
        type: band.type === 'peak' ? 'peaking' : band.type,
        gain: band.gain,
        Q: band.q,
      });
    });

    // Create compressor
    compressorRef.current = new Tone.Compressor({
      threshold: settings.threshold,
      ratio: settings.ratio,
      attack: settings.attack,
      release: settings.release,
      knee: settings.knee,
    });

    // Create limiter
    limiterRef.current = new Tone.Limiter(settings.limiterCeiling);

    // Create master gain
    gainRef.current = new Tone.Gain(1);

    // Create meter for level monitoring (smoothing of 0.8 for visual smoothness)
    meterRef.current = new Tone.Meter({ smoothing: 0.8 });

    setState((prev) => ({ ...prev, isInitialized: true }));
  }, [state.isInitialized, settings]);

  // Rebuild the audio chain based on current settings and bypass state
  const rebuildChain = useCallback(() => {
    if (!playerRef.current || !gainRef.current) return;

    // Disconnect everything first
    playerRef.current.disconnect();
    eqFiltersRef.current.forEach((f) => f.disconnect());
    compressorRef.current?.disconnect();
    limiterRef.current?.disconnect();
    gainRef.current.disconnect();
    meterRef.current?.disconnect();

    if (state.isBypassed) {
      // Bypass mode: player -> gain -> meter -> destination
      playerRef.current.connect(gainRef.current);
      if (meterRef.current) {
        gainRef.current.connect(meterRef.current);
      }
      gainRef.current.toDestination();
      return;
    }

    // Build chain based on enabled effects
    let lastNode: Tone.ToneAudioNode = playerRef.current;

    // EQ chain
    if (settings.eqEnabled && eqFiltersRef.current.length > 0) {
      lastNode.connect(eqFiltersRef.current[0]);
      for (let i = 1; i < eqFiltersRef.current.length; i++) {
        eqFiltersRef.current[i - 1].connect(eqFiltersRef.current[i]);
      }
      lastNode = eqFiltersRef.current[eqFiltersRef.current.length - 1];
    }

    // Compressor
    if (settings.compressorEnabled && compressorRef.current) {
      lastNode.connect(compressorRef.current);
      lastNode = compressorRef.current;
    }

    // Limiter
    if (settings.limiterEnabled && limiterRef.current) {
      lastNode.connect(limiterRef.current);
      lastNode = limiterRef.current;
    }

    // Master gain -> meter -> destination
    lastNode.connect(gainRef.current);
    if (meterRef.current) {
      gainRef.current.connect(meterRef.current);
    }
    gainRef.current.toDestination();
  }, [state.isBypassed, settings.eqEnabled, settings.compressorEnabled, settings.limiterEnabled]);

  // Load audio file
  const loadAudio = useCallback(async (url: string) => {
    initializeNodes();
    setState((prev) => ({ ...prev, isLoading: true }));

    try {
      if (playerRef.current) {
        // Stop any current playback
        if (playerRef.current.state === 'started') {
          playerRef.current.stop();
        }

        await playerRef.current.load(url);
        const duration = playerRef.current.buffer.duration;

        setState((prev) => ({
          ...prev,
          duration,
          currentTime: 0,
          isPlaying: false,
          isLoading: false,
        }));

        // Rebuild chain after loading
        rebuildChain();
      }
    } catch (error) {
      console.error('Failed to load audio:', error);
      setState((prev) => ({ ...prev, isLoading: false }));
      throw error;
    }
  }, [initializeNodes, rebuildChain]);

  // Play
  const play = useCallback(async () => {
    if (!playerRef.current || !playerRef.current.loaded) return;

    // Start Tone.js context if not started
    if (Tone.context.state !== 'running') {
      await Tone.start();
    }

    // Rebuild chain before playing
    rebuildChain();

    startTimeRef.current = Tone.now() - state.currentTime;
    playerRef.current.start(undefined, state.currentTime);
    setState((prev) => ({ ...prev, isPlaying: true }));

    // Start time update loop
    const updateTime = () => {
      if (playerRef.current?.state === 'started') {
        const currentTime = Tone.now() - startTimeRef.current;
        if (currentTime >= state.duration) {
          // Finished
          playerRef.current.stop();
          setState((prev) => ({ ...prev, isPlaying: false, currentTime: 0 }));
          return;
        }
        setState((prev) => ({ ...prev, currentTime }));
        animationRef.current = requestAnimationFrame(updateTime);
      }
    };
    animationRef.current = requestAnimationFrame(updateTime);
  }, [state.currentTime, state.duration, rebuildChain]);

  // Pause
  const pause = useCallback(() => {
    if (playerRef.current?.state === 'started') {
      playerRef.current.stop();
    }
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setState((prev) => ({ ...prev, isPlaying: false }));
  }, []);

  // Stop
  const stop = useCallback(() => {
    pause();
    setState((prev) => ({ ...prev, currentTime: 0 }));
  }, [pause]);

  // Seek
  const seek = useCallback((time: number) => {
    const wasPlaying = playerRef.current?.state === 'started';
    if (wasPlaying && playerRef.current) {
      playerRef.current.stop();
    }
    setState((prev) => ({ ...prev, currentTime: Math.max(0, Math.min(time, prev.duration)) }));
    if (wasPlaying) {
      // Restart from new position
      setTimeout(() => play(), 50);
    }
  }, [play]);

  // Set volume
  const setVolume = useCallback((volume: number) => {
    if (gainRef.current) {
      gainRef.current.gain.value = volume;
    }
  }, []);

  // Set bypassed
  const setBypassed = useCallback((bypassed: boolean) => {
    setState((prev) => ({ ...prev, isBypassed: bypassed }));
  }, []);

  // Update settings
  const updateSettings = useCallback((newSettings: Partial<PreviewSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };

      // Apply EQ changes immediately
      if (newSettings.eqBands && eqFiltersRef.current.length === newSettings.eqBands.length) {
        newSettings.eqBands.forEach((band, i) => {
          const filter = eqFiltersRef.current[i];
          filter.frequency.value = band.frequency;
          filter.gain.value = band.gain;
          filter.Q.value = band.q;
          filter.type = band.type === 'peak' ? 'peaking' : band.type;
        });
      }

      // Apply compressor changes
      if (compressorRef.current) {
        if (newSettings.threshold !== undefined) compressorRef.current.threshold.value = newSettings.threshold;
        if (newSettings.ratio !== undefined) compressorRef.current.ratio.value = newSettings.ratio;
        if (newSettings.attack !== undefined) compressorRef.current.attack.value = newSettings.attack;
        if (newSettings.release !== undefined) compressorRef.current.release.value = newSettings.release;
        if (newSettings.knee !== undefined) compressorRef.current.knee.value = newSettings.knee;
      }

      // Apply limiter changes
      if (limiterRef.current && newSettings.limiterCeiling !== undefined) {
        limiterRef.current.threshold.value = newSettings.limiterCeiling;
      }

      return updated;
    });
  }, []);

  // Update single EQ band
  const updateEQBand = useCallback((index: number, band: Partial<EQBandSettings>) => {
    setSettings((prev) => {
      const newBands = [...prev.eqBands];
      newBands[index] = { ...newBands[index], ...band };

      // Apply to Tone.js filter immediately
      if (eqFiltersRef.current[index]) {
        const filter = eqFiltersRef.current[index];
        if (band.frequency !== undefined) filter.frequency.value = band.frequency;
        if (band.gain !== undefined) filter.gain.value = band.gain;
        if (band.q !== undefined) filter.Q.value = band.q;
        if (band.type !== undefined) filter.type = band.type === 'peak' ? 'peaking' : band.type;
      }

      return { ...prev, eqBands: newBands };
    });
  }, []);

  // Rebuild chain when bypass or enable states change
  useEffect(() => {
    if (state.isInitialized) {
      rebuildChain();
    }
  }, [state.isBypassed, settings.eqEnabled, settings.compressorEnabled, settings.limiterEnabled, state.isInitialized, rebuildChain]);

  // Get current audio level from meter (in dB)
  const getLevel = useCallback((): number => {
    if (meterRef.current) {
      const value = meterRef.current.getValue();
      // Tone.Meter returns a number or array (for multi-channel)
      if (typeof value === 'number') {
        return value;
      }
      // For stereo, return the max of both channels
      if (Array.isArray(value)) {
        return Math.max(...value);
      }
    }
    return -Infinity;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      playerRef.current?.dispose();
      eqFiltersRef.current.forEach((f) => f.dispose());
      compressorRef.current?.dispose();
      limiterRef.current?.dispose();
      gainRef.current?.dispose();
      meterRef.current?.dispose();
    };
  }, []);

  const value: AudioPreviewContextValue = {
    state,
    settings,
    loadAudio,
    play,
    pause,
    stop,
    seek,
    setVolume,
    setBypassed,
    updateSettings,
    updateEQBand,
    getLevel,
  };

  return (
    <AudioPreviewContext.Provider value={value}>
      {children}
    </AudioPreviewContext.Provider>
  );
}
