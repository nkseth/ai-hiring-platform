'use client';

import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ACTION_ICONS, ACTION_COLORS } from '../constants';
import { BULK_ACTION_OPTIONS } from '../types';
import type { BulkActionType } from '../types';

interface ActionStepProps {
  selectedAction: BulkActionType | null;
  onSelectAction: (action: BulkActionType) => void;
}

export function ActionStep({
  selectedAction,
  onSelectAction
}: ActionStepProps) {
  return (
    <div className='space-y-4'>
      <div className='space-y-1'>
        <h3 className='text-sm font-medium'>Choose an action</h3>
        <p className='text-muted-foreground text-xs'>
          Select what you want to do with the candidates
        </p>
      </div>
      <div className='grid grid-cols-2 gap-3'>
        {BULK_ACTION_OPTIONS.map((action) => {
          const Icon = ACTION_ICONS[action.value];
          const colors = ACTION_COLORS[action.value];
          const isSelected = selectedAction === action.value;

          return (
            <button
              key={action.value}
              type='button'
              onClick={() => onSelectAction(action.value)}
              className={cn(
                'relative flex flex-col items-start rounded-xl border-2 p-4 text-left transition-all',
                isSelected
                  ? `${colors.border} ${colors.bg}`
                  : `border-border ${colors.hover}`
              )}
            >
              {isSelected && (
                <div
                  className={cn(
                    'absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full',
                    colors.bg
                  )}
                >
                  <Check className={cn('h-3 w-3', colors.text)} />
                </div>
              )}
              <div
                className={cn(
                  'mb-3 flex h-10 w-10 items-center justify-center rounded-lg',
                  isSelected ? colors.bg : 'bg-muted'
                )}
              >
                <Icon
                  className={cn(
                    'h-5 w-5',
                    isSelected ? colors.text : 'text-muted-foreground'
                  )}
                />
              </div>
              <span
                className={cn(
                  'text-sm font-medium',
                  isSelected ? colors.text : 'text-foreground'
                )}
              >
                {action.label}
              </span>
              <span className='text-muted-foreground mt-0.5 text-xs'>
                {action.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
