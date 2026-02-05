import { useState, ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

export interface ParameterGroupProps {
  title: string;
  children: ReactNode;
  defaultExpanded?: boolean;
  collapsible?: boolean;
  className?: string;
}

export const ParameterGroup = ({
  title,
  children,
  defaultExpanded = false,
  collapsible = true,
  className = '',
}: ParameterGroupProps) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (!collapsible) {
    return (
      <div className={`space-y-3 ${className}`}>
        <h4 className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
          {title}
        </h4>
        <div className="space-y-3">{children}</div>
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary transition-colors w-full"
      >
        {expanded ? (
          <ChevronDown size={16} className="text-primary" />
        ) : (
          <ChevronRight size={16} />
        )}
        <span className="font-medium">{expanded ? 'Hide' : 'Show'} {title}</span>
      </button>
      <div
        className={`overflow-hidden transition-all duration-200 ${
          expanded ? 'max-h-[500px] opacity-100 mt-4' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="p-4 bg-surface-container rounded-xl border border-outline-variant space-y-3">
          {children}
        </div>
      </div>
    </div>
  );
};

ParameterGroup.displayName = 'ParameterGroup';
