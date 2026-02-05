import { forwardRef, useId } from 'react';

export interface ParameterSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  showValue?: boolean;
  formatValue?: (value: number) => string;
  className?: string;
}

export const ParameterSlider = forwardRef<HTMLInputElement, ParameterSliderProps>(
  (
    {
      label,
      value,
      onChange,
      min,
      max,
      step = 1,
      unit = '',
      disabled = false,
      showValue = true,
      formatValue,
      className = '',
    },
    ref
  ) => {
    const id = useId();

    const displayValue = formatValue
      ? formatValue(value)
      : `${value}${unit}`;

    // Calculate percentage for gradient fill
    const percentage = ((value - min) / (max - min)) * 100;

    return (
      <div className={`flex items-center gap-4 ${className}`}>
        <label
          htmlFor={id}
          className="text-sm text-on-surface-variant font-medium min-w-[80px]"
        >
          {label}
        </label>
        <div className="flex-1 relative">
          <input
            ref={ref}
            id={id}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            disabled={disabled}
            className="w-full h-2 bg-surface-container rounded-full appearance-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-4
              [&::-webkit-slider-thumb]:h-4
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-primary
              [&::-webkit-slider-thumb]:shadow-md
              [&::-webkit-slider-thumb]:cursor-pointer
              [&::-webkit-slider-thumb]:transition-transform
              [&::-webkit-slider-thumb]:hover:scale-110
              [&::-moz-range-thumb]:w-4
              [&::-moz-range-thumb]:h-4
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:bg-primary
              [&::-moz-range-thumb]:border-0
              [&::-moz-range-thumb]:shadow-md
              [&::-moz-range-thumb]:cursor-pointer"
            style={{
              background: `linear-gradient(to right, var(--color-primary) 0%, var(--color-primary) ${percentage}%, var(--color-surface-container) ${percentage}%, var(--color-surface-container) 100%)`,
            }}
          />
        </div>
        {showValue && (
          <span className="text-sm text-on-surface-variant font-mono min-w-[60px] text-right">
            {displayValue}
          </span>
        )}
      </div>
    );
  }
);

ParameterSlider.displayName = 'ParameterSlider';
