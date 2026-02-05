import { forwardRef, useId } from 'react';

export interface ParameterToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export const ParameterToggle = forwardRef<HTMLInputElement, ParameterToggleProps>(
  ({ label, checked, onChange, disabled = false, className = '' }, ref) => {
    const id = useId();

    return (
      <label
        htmlFor={id}
        className={`inline-flex items-center gap-3 cursor-pointer select-none ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        } ${className}`}
      >
        <div className="relative">
          <input
            ref={ref}
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            disabled={disabled}
            className="sr-only peer"
          />
          {/* Track */}
          <div
            className={`w-11 h-6 rounded-full transition-colors ${
              checked
                ? 'bg-primary'
                : 'bg-surface-container-high border-2 border-outline'
            }`}
          />
          {/* Thumb */}
          <div
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full transition-all shadow-md ${
              checked
                ? 'translate-x-5 bg-on-primary'
                : 'translate-x-0 bg-outline'
            }`}
          />
        </div>
        <span className="text-sm font-medium text-on-surface">{label}</span>
      </label>
    );
  }
);

ParameterToggle.displayName = 'ParameterToggle';
