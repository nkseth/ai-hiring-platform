'use client';

import { memo } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Step {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  isActive: boolean;
  isClickable: boolean;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: string;
  onStepClick?: (stepId: string) => void;
  className?: string;
}

export const StepIndicator = memo(function StepIndicator({
  steps,
  onStepClick,
  className
}: StepIndicatorProps) {
  return (
    <div className={cn('w-full', className)}>
      <nav aria-label="Assessment creation progress">
        {/* Desktop View */}
        <ol className="hidden md:flex items-center justify-center space-x-8 mb-8">
          {steps.map((step, index) => (
            <li key={step.id} className="flex items-center">
              {/* Step Circle */}
              <div className="flex items-center">
                <button
                  onClick={() => step.isClickable && onStepClick?.(step.id)}
                  disabled={!step.isClickable}
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-200',
                    {
                      // Completed step
                      'border-primary bg-primary text-primary-foreground hover:bg-primary/90':
                        step.isCompleted,
                      // Active step
                      'border-primary bg-background text-primary shadow-md':
                        step.isActive && !step.isCompleted,
                      // Inactive/future step
                      'border-muted-foreground/30 bg-background text-muted-foreground':
                        !step.isActive && !step.isCompleted,
                      // Clickable states
                      'cursor-pointer hover:border-primary/60': 
                        step.isClickable && !step.isActive,
                      'cursor-not-allowed': 
                        !step.isClickable
                    }
                  )}
                  aria-current={step.isActive ? 'step' : undefined}
                >
                  {step.isCompleted ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <span className="text-sm font-semibold">{index + 1}</span>
                  )}
                </button>
                
                {/* Step Content */}
                <div className="ml-4 min-w-0">
                  <div
                    className={cn(
                      'text-sm font-medium transition-colors duration-200',
                      {
                        'text-primary': step.isActive || step.isCompleted,
                        'text-muted-foreground': !step.isActive && !step.isCompleted
                      }
                    )}
                  >
                    {step.title}
                  </div>
                  <div
                    className={cn(
                      'text-xs transition-colors duration-200',
                      {
                        'text-muted-foreground': step.isActive || step.isCompleted,
                        'text-muted-foreground/60': !step.isActive && !step.isCompleted
                      }
                    )}
                  >
                    {step.description}
                  </div>
                </div>
              </div>
              
              {/* Connector line */}
              {index < steps.length - 1 && (
                <ChevronRight 
                  className={cn(
                    'h-5 w-5 ml-8 transition-colors duration-200',
                    {
                      'text-primary': step.isCompleted,
                      'text-muted-foreground/40': !step.isCompleted
                    }
                  )}
                />
              )}
            </li>
          ))}
        </ol>

        {/* Mobile View */}
        <div className="md:hidden mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-muted-foreground">
              Step {steps.findIndex(s => s.isActive) + 1} of {steps.length}
            </span>
            <span className="text-xs text-muted-foreground">
              {Math.round(((steps.findIndex(s => s.isActive) + 1) / steps.length) * 100)}% Complete
            </span>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-muted rounded-full h-2 mb-3">
            <div
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{
                width: `${((steps.findIndex(s => s.isActive) + 1) / steps.length) * 100}%`
              }}
            />
          </div>
          
          {/* Current Step Info */}
          {steps.map(step => 
            step.isActive && (
              <div key={step.id} className="text-center">
                <h3 className="font-medium text-primary">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            )
          )}
        </div>
      </nav>
    </div>
  );
});

StepIndicator.displayName = 'StepIndicator';