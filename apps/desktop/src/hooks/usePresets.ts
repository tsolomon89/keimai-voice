import { useState, useEffect, useCallback } from 'react';
import { NoiseReductionParams } from '../components/voice-editor/NoiseReductionModule';
import { EqualizerParams } from '../components/voice-editor/EqualizerModule';
import { LevelsParams } from '../components/voice-editor/LevelsModule';

export interface CustomPreset {
  id: string;
  name: string;
  createdAt: number;
  noise: NoiseReductionParams;
  eq: EqualizerParams;
  levels: LevelsParams;
}

const STORAGE_KEY = 'keimai-voice-editor-presets';

function generateId(): string {
  return `preset-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function loadPresetsFromStorage(): CustomPreset[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load presets from storage:', e);
  }
  return [];
}

function savePresetsToStorage(presets: CustomPreset[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
  } catch (e) {
    console.error('Failed to save presets to storage:', e);
  }
}

export interface UsePresetsReturn {
  presets: CustomPreset[];
  savePreset: (name: string, params: {
    noise: NoiseReductionParams;
    eq: EqualizerParams;
    levels: LevelsParams;
  }) => CustomPreset;
  loadPreset: (id: string) => CustomPreset | undefined;
  deletePreset: (id: string) => void;
  renamePreset: (id: string, newName: string) => void;
  updatePreset: (id: string, params: {
    noise: NoiseReductionParams;
    eq: EqualizerParams;
    levels: LevelsParams;
  }) => void;
}

export function usePresets(): UsePresetsReturn {
  const [presets, setPresets] = useState<CustomPreset[]>(() => loadPresetsFromStorage());

  // Sync to localStorage whenever presets change
  useEffect(() => {
    savePresetsToStorage(presets);
  }, [presets]);

  const savePreset = useCallback((
    name: string,
    params: {
      noise: NoiseReductionParams;
      eq: EqualizerParams;
      levels: LevelsParams;
    }
  ): CustomPreset => {
    const newPreset: CustomPreset = {
      id: generateId(),
      name,
      createdAt: Date.now(),
      noise: { ...params.noise },
      eq: { ...params.eq },
      levels: { ...params.levels },
    };

    setPresets(prev => [...prev, newPreset]);
    return newPreset;
  }, []);

  const loadPreset = useCallback((id: string): CustomPreset | undefined => {
    return presets.find(p => p.id === id);
  }, [presets]);

  const deletePreset = useCallback((id: string): void => {
    setPresets(prev => prev.filter(p => p.id !== id));
  }, []);

  const renamePreset = useCallback((id: string, newName: string): void => {
    setPresets(prev =>
      prev.map(p => (p.id === id ? { ...p, name: newName } : p))
    );
  }, []);

  const updatePreset = useCallback((
    id: string,
    params: {
      noise: NoiseReductionParams;
      eq: EqualizerParams;
      levels: LevelsParams;
    }
  ): void => {
    setPresets(prev =>
      prev.map(p =>
        p.id === id
          ? {
              ...p,
              noise: { ...params.noise },
              eq: { ...params.eq },
              levels: { ...params.levels },
            }
          : p
      )
    );
  }, []);

  return {
    presets,
    savePreset,
    loadPreset,
    deletePreset,
    renamePreset,
    updatePreset,
  };
}
