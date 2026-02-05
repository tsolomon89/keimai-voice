import { forwardRef, useId } from 'react';

export interface SelectOption {
  value: string | number;
  label: string;
}

export interface ParameterSelectProps {
  label: string;
  value: string | number;
  onChange: (value: string | number) => void;
  options: SelectOption[];
  disabled?: boolean;
  className?: string;
}

export const ParameterSelect = forwardRef<HTMLSelectElement, ParameterSelectProps>(
  ({ label, value, onChange, options, disabled = false, className = '' }, ref) => {
    const id = useId();

    return (
      <div className={`flex items-center gap-4 ${className}`}>
        <label
          htmlFor={id}
          className="text-sm text-on-surface-variant font-medium min-w-[80px]"
        >
          {label}
        </label>
        <select
          ref={ref}
          id={id}
          value={value}
          onChange={(e) => {
            const opt = options.find(o => String(o.value) === e.target.value);
            if (opt) onChange(opt.value);
          }}
          disabled={disabled}
          className="flex-1 h-9 px-3 rounded-lg bg-surface-container border border-outline text-on-surface text-sm
            focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary
            disabled:opacity-50 disabled:cursor-not-allowed
            appearance-none cursor-pointer"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
            backgroundPosition: 'right 0.5rem center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '1.5em 1.5em',
            paddingRight: '2.5rem',
          }}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  }
);

ParameterSelect.displayName = 'ParameterSelect';
