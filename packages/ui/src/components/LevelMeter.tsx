import { useEffect, useRef, useState } from 'react';

export interface LevelMeterProps {
  /** Current level in dB (-60 to 0) */
  level: number;
  /** Peak level in dB */
  peak?: number;
  /** Orientation */
  orientation?: 'horizontal' | 'vertical';
  /** Show peak indicator */
  showPeak?: boolean;
  /** Show dB scale markers */
  showScale?: boolean;
  /** Height for horizontal, width for vertical */
  size?: number;
  /** CSS class name */
  className?: string;
}

const DB_MIN = -60;
const DB_MAX = 0;
const PEAK_HOLD_TIME = 1500; // ms

function dbToPercent(db: number): number {
  const clamped = Math.max(DB_MIN, Math.min(DB_MAX, db));
  return ((clamped - DB_MIN) / (DB_MAX - DB_MIN)) * 100;
}

function getSegmentColor(percent: number): string {
  if (percent > 90) return 'bg-error'; // Red for clipping
  if (percent > 75) return 'bg-warning'; // Yellow/orange for hot
  return 'bg-primary'; // Normal level
}

export const LevelMeter = ({
  level,
  peak,
  orientation = 'horizontal',
  showPeak = true,
  showScale = false,
  size = 8,
  className = '',
}: LevelMeterProps) => {
  const [peakHold, setPeakHold] = useState<number>(DB_MIN);
  const peakTimeoutRef = useRef<number | null>(null);

  const levelPercent = dbToPercent(level);
  const peakPercent = dbToPercent(showPeak ? (peak ?? peakHold) : DB_MIN);

  // Update peak hold
  useEffect(() => {
    if (level > peakHold) {
      setPeakHold(level);

      // Clear existing timeout
      if (peakTimeoutRef.current) {
        clearTimeout(peakTimeoutRef.current);
      }

      // Set new timeout to decay peak
      peakTimeoutRef.current = window.setTimeout(() => {
        setPeakHold(DB_MIN);
      }, PEAK_HOLD_TIME);
    }
  }, [level, peakHold]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (peakTimeoutRef.current) {
        clearTimeout(peakTimeoutRef.current);
      }
    };
  }, []);

  const isVertical = orientation === 'vertical';

  const scaleMarkers = [-48, -36, -24, -12, -6, 0];

  return (
    <div
      className={`relative ${isVertical ? 'flex flex-col-reverse' : 'flex flex-col'} ${className}`}
      style={isVertical ? { width: size } : { height: size }}
    >
      {/* Meter track */}
      <div
        className={`relative bg-surface-container-high rounded-full overflow-hidden ${
          isVertical ? 'flex-1 w-full' : 'w-full h-full'
        }`}
      >
        {/* Level fill */}
        <div
          className={`absolute transition-all duration-75 rounded-full ${getSegmentColor(levelPercent)}`}
          style={
            isVertical
              ? {
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: `${levelPercent}%`,
                }
              : {
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: `${levelPercent}%`,
                }
          }
        />

        {/* Peak indicator */}
        {showPeak && peakPercent > 0 && (
          <div
            className="absolute bg-on-surface transition-all duration-75"
            style={
              isVertical
                ? {
                    bottom: `${peakPercent}%`,
                    left: 0,
                    right: 0,
                    height: 2,
                    transform: 'translateY(50%)',
                  }
                : {
                    top: 0,
                    bottom: 0,
                    left: `${peakPercent}%`,
                    width: 2,
                    transform: 'translateX(-50%)',
                  }
            }
          />
        )}
      </div>

      {/* Scale markers */}
      {showScale && (
        <div
          className={`absolute ${
            isVertical
              ? 'left-full ml-1 top-0 bottom-0 flex flex-col-reverse justify-between'
              : 'top-full mt-1 left-0 right-0 flex justify-between'
          }`}
        >
          {scaleMarkers.map((db) => (
            <span
              key={db}
              className="text-[10px] text-on-surface-variant/60 font-mono"
              style={
                isVertical
                  ? { position: 'absolute', bottom: `${dbToPercent(db)}%`, transform: 'translateY(50%)' }
                  : { position: 'absolute', left: `${dbToPercent(db)}%`, transform: 'translateX(-50%)' }
              }
            >
              {db}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

LevelMeter.displayName = 'LevelMeter';

// ==================== Stereo Meter ====================

export interface StereoLevelMeterProps {
  leftLevel: number;
  rightLevel: number;
  leftPeak?: number;
  rightPeak?: number;
  orientation?: 'horizontal' | 'vertical';
  showPeak?: boolean;
  showScale?: boolean;
  size?: number;
  gap?: number;
  className?: string;
}

export const StereoLevelMeter = ({
  leftLevel,
  rightLevel,
  leftPeak,
  rightPeak,
  orientation = 'horizontal',
  showPeak = true,
  showScale = false,
  size = 6,
  gap = 2,
  className = '',
}: StereoLevelMeterProps) => {
  const isVertical = orientation === 'vertical';

  return (
    <div
      className={`flex ${isVertical ? 'flex-row' : 'flex-col'} ${className}`}
      style={{ gap }}
    >
      <LevelMeter
        level={leftLevel}
        peak={leftPeak}
        orientation={orientation}
        showPeak={showPeak}
        showScale={false}
        size={size}
      />
      <LevelMeter
        level={rightLevel}
        peak={rightPeak}
        orientation={orientation}
        showPeak={showPeak}
        showScale={showScale}
        size={size}
      />
    </div>
  );
};

StereoLevelMeter.displayName = 'StereoLevelMeter';
