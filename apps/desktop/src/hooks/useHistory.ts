import { useState, useCallback, useRef, useEffect } from 'react';

export interface UseHistoryOptions {
  /** Maximum number of history entries to keep */
  maxHistory?: number;
  /** Debounce time in ms before adding a new history entry */
  debounceMs?: number;
}

export interface UseHistoryReturn<T> {
  /** Current state value */
  state: T;
  /** Update state (adds to history after debounce) */
  set: (value: T | ((prev: T) => T)) => void;
  /** Immediate set without adding to history */
  setWithoutHistory: (value: T | ((prev: T) => T)) => void;
  /** Undo to previous state */
  undo: () => void;
  /** Redo to next state */
  redo: () => void;
  /** Whether undo is available */
  canUndo: boolean;
  /** Whether redo is available */
  canRedo: boolean;
  /** Clear all history */
  clearHistory: () => void;
  /** Number of undo steps available */
  undoCount: number;
  /** Number of redo steps available */
  redoCount: number;
}

export function useHistory<T>(
  initialState: T,
  options: UseHistoryOptions = {}
): UseHistoryReturn<T> {
  const { maxHistory = 50, debounceMs = 500 } = options;

  const [state, setState] = useState<T>(initialState);
  const [past, setPast] = useState<T[]>([]);
  const [future, setFuture] = useState<T[]>([]);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<T>(initialState);

  // Clear debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const addToHistory = useCallback((newState: T) => {
    // Only add if different from last saved state
    if (JSON.stringify(newState) === JSON.stringify(lastSavedRef.current)) {
      return;
    }

    setPast(prev => {
      const newPast = [...prev, lastSavedRef.current];
      // Trim to maxHistory
      if (newPast.length > maxHistory) {
        return newPast.slice(-maxHistory);
      }
      return newPast;
    });

    // Clear future on new change
    setFuture([]);
    lastSavedRef.current = newState;
  }, [maxHistory]);

  const set = useCallback((value: T | ((prev: T) => T)) => {
    setState(prev => {
      const newState = typeof value === 'function' ? (value as (prev: T) => T)(prev) : value;

      // Debounce adding to history
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = setTimeout(() => {
        addToHistory(newState);
      }, debounceMs);

      return newState;
    });
  }, [addToHistory, debounceMs]);

  const setWithoutHistory = useCallback((value: T | ((prev: T) => T)) => {
    setState(prev => {
      const newState = typeof value === 'function' ? (value as (prev: T) => T)(prev) : value;
      lastSavedRef.current = newState;
      return newState;
    });
  }, []);

  const undo = useCallback(() => {
    if (past.length === 0) return;

    // Flush any pending debounced change
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    const previous = past[past.length - 1];
    const newPast = past.slice(0, -1);

    setPast(newPast);
    setFuture(prev => [state, ...prev]);
    setState(previous);
    lastSavedRef.current = previous;
  }, [past, state]);

  const redo = useCallback(() => {
    if (future.length === 0) return;

    const next = future[0];
    const newFuture = future.slice(1);

    setFuture(newFuture);
    setPast(prev => [...prev, state]);
    setState(next);
    lastSavedRef.current = next;
  }, [future, state]);

  const clearHistory = useCallback(() => {
    setPast([]);
    setFuture([]);
    lastSavedRef.current = state;
  }, [state]);

  return {
    state,
    set,
    setWithoutHistory,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    clearHistory,
    undoCount: past.length,
    redoCount: future.length,
  };
}
