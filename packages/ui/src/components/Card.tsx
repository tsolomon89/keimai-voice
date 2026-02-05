import { HTMLAttributes } from 'react';

export const Card = ({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      className={`theme-card rounded-2xl text-on-surface ${className || ''}`}
      {...props}
    >
        {children}
    </div>
  );
};

export const CardHeader = ({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div className={`flex flex-col space-y-1.5 p-6 ${className || ''}`} {...props}>{children}</div>
);

export const CardTitle = ({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) => (
    <h3 className={`font-normal text-xl leading-none tracking-tight text-on-surface ${className || ''}`} {...props}>{children}</h3>
);

export const CardContent = ({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) => (
    <div className={`p-6 pt-0 ${className || ''}`} {...props}>{children}</div>
);
