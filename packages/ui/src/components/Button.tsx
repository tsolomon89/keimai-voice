import { ButtonHTMLAttributes, forwardRef } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'themed';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    // M3 Base Styles: rounded-full (Pill), font-medium
    const baseStyle = "inline-flex items-center justify-center rounded-full font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50";

    // M3 Variant Mapping - using theme shadow utilities
    const variants = {
      primary: "bg-primary text-on-primary shadow-button hover:shadow-button-hover hover:bg-primary/90 active:scale-95", // Filled with theme shadow
      secondary: "bg-secondary-container text-on-secondary-container shadow-button hover:shadow-button-hover hover:bg-secondary-container/80", // Tonal
      outline: "border border-outline bg-transparent text-primary hover:bg-primary/10", // Outlined Button
      ghost: "hover:bg-on-surface/10 text-primary", // Text Button
      themed: "theme-button text-on-primary", // Full theme styling from CSS
    };

    const sizes = {
        sm: "h-8 px-4 text-xs",
        md: "h-10 px-6 py-2", // M3 buttons are usually 40dp height
        lg: "h-12 px-8"
    };

    const combinedClass = `${baseStyle} ${variants[variant]} ${sizes[size]} ${className || ''}`;

    return (
      <button
        ref={ref}
        className={combinedClass}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
