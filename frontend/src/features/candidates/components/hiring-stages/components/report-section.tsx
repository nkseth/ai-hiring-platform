'use client';

import { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';

interface ReportSectionProps {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  collapsible?: boolean;
  cardClassName?: string;
}

export function ReportSection({
  title,
  icon,
  children,
  defaultOpen = true,
  className,
  collapsible = false,
  cardClassName
}: ReportSectionProps) {
  if (collapsible) {
    return (
      <Collapsible defaultOpen={defaultOpen} className={cn("rounded-lg border border-border shadow-sm", className)}>
        <div className="bg-card text-card-foreground">
          <CollapsibleTrigger className="flex w-full items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              {icon}
              <span>{title}</span>
            </div>
            <ChevronDown className="h-4 w-4 transition-transform duration-200 ease-in-out group-data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="p-4 pt-0">
              {children}
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    );
  }
  
  return (
    <Card className={cn("border border-border shadow-sm", cardClassName, className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {children}
      </CardContent>
    </Card>
  );
}
