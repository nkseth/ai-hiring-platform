'use client';
import { cn } from '@/lib/utils';

interface CircularProgressProps {
  value: number | null;
  renderLabel?: (progress: number) => number | string;
  size?: number;
  strokeWidth?: number;
  circleStrokeWidth?: number;
  progressStrokeWidth?: number;
  shape?: 'square' | 'round';
  className?: string;
  progressClassName?: string;
  labelClassName?: string;
  showLabel?: boolean;
}

const CircularProgress = ({
  value,
  renderLabel,
  className,
  progressClassName,
  labelClassName,
  showLabel = true,
  shape = 'round',
  size = 60,
  strokeWidth,
  circleStrokeWidth = 8,
  progressStrokeWidth = 8
}: CircularProgressProps) => {
  const safeValue = value !== null && value !== undefined ? value : 0;

  const radius =
    size / 2 - Math.max(circleStrokeWidth, progressStrokeWidth) / 2;
  const circumference = Math.ceil(2 * Math.PI * radius);
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (safeValue / 100) * circumference;

  const getProgressColor = () => {
    if (safeValue >= 80) return 'stroke-emerald-500';
    if (safeValue >= 60) return 'stroke-blue-500';
    if (safeValue >= 40) return 'stroke-amber-500';
    return 'stroke-red-500';
  };

  const getLabelColor = () => {
    if (safeValue >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (safeValue >= 60) return 'text-blue-600 dark:text-blue-400';
    if (safeValue >= 40) return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };

  return (
    <div className='relative inline-flex items-center justify-center'>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className='-rotate-90 transform'
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill='transparent'
          strokeWidth={strokeWidth ?? circleStrokeWidth}
          className={cn('stroke-muted-foreground/20', className)}
        />

        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill='transparent'
          strokeWidth={strokeWidth ?? progressStrokeWidth}
          strokeLinecap={shape}
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          className={cn(
            'transition-all duration-700 ease-out',
            getProgressColor(),
            progressClassName
          )}
          style={{
            filter: 'drop-shadow(0 1px 2px rgb(0 0 0 / 0.1))'
          }}
        />
      </svg>

      {showLabel && (
        <div
          className={cn(
            'absolute inset-0 flex items-center justify-center text-sm font-bold',
            getLabelColor(),
            labelClassName
          )}
        >
          {renderLabel ? renderLabel(safeValue) : `${safeValue}`}
        </div>
      )}
    </div>
  );
};

export default CircularProgress;
