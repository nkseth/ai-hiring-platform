'use client';

import { cn } from '@/lib/utils';
import { Check, X, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export interface PasswordStrength {
  score: number;
  feedback: string;
  requirements: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecialChar: boolean;
  };
}

export function calculatePasswordStrength(password: string): PasswordStrength {
  const requirements = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
  };

  const score = Object.values(requirements).filter(Boolean).length;
  
  let feedback = '';
  if (score === 0) feedback = '';
  else if (score < 3) feedback = 'Weak';
  else if (score < 5) feedback = 'Medium';
  else feedback = 'Strong';

  return { score, feedback, requirements };
}

interface PasswordStrengthIndicatorProps {
  password: string;
  className?: string;
}

export function PasswordStrengthIndicator({ 
  password, 
  className 
}: PasswordStrengthIndicatorProps) {
  const strength = calculatePasswordStrength(password);
  
  if (!password) return null;

  const getStrengthColor = () => {
    if (strength.score < 3) return 'bg-destructive';
    if (strength.score < 5) return 'bg-yellow-500';
    return 'bg-primary';
  };

  const getStrengthTextColor = () => {
    if (strength.score < 3) return 'text-destructive';
    if (strength.score < 5) return 'text-yellow-600';
    return 'text-primary';
  };

  return (
    <div className={cn('space-y-2', className)}>
      {/* Strength Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Password strength</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-3 w-3 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <div className="space-y-1">
                  <RequirementItem
                    met={strength.requirements.minLength}
                    text="At least 8 characters"
                  />
                  <RequirementItem
                    met={strength.requirements.hasUppercase}
                    text="One uppercase letter"
                  />
                  <RequirementItem
                    met={strength.requirements.hasLowercase}
                    text="One lowercase letter"
                  />
                  <RequirementItem
                    met={strength.requirements.hasNumber}
                    text="One number"
                  />
                  <RequirementItem
                    met={strength.requirements.hasSpecialChar}
                    text="One special character"
                  />
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
          <span className={cn('font-medium', getStrengthTextColor())}>
            {strength.feedback}
          </span>
        </div>
        <div className="flex space-x-1">
          {[1, 2, 3, 4, 5].map((level) => (
            <div
              key={level}
              className={cn(
                'h-1 flex-1 rounded-full transition-colors',
                level <= strength.score
                  ? getStrengthColor()
                  : 'bg-muted'
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface RequirementItemProps {
  met: boolean;
  text: string;
}

function RequirementItem({ met, text }: RequirementItemProps) {
  return (
    <div className="flex items-center space-x-2 text-xs">
      {met ? (
        <Check className="h-3 w-3 text-green-400 flex-shrink-0" />
      ) : (
        <X className="h-3 w-3 text-destructive flex-shrink-0" />
      )}
      <span className={"text-white/95"}>
        {text}
      </span>
    </div>
  );
}

export function isPasswordStrong(password: string): boolean {
  const strength = calculatePasswordStrength(password);
  return strength.score >= 3; // Accept medium or strong passwords
}
