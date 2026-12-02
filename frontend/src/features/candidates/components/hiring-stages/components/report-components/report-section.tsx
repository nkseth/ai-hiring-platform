'use client';

import { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface ReportSectionProps {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  className?: string;
  titleClassName?: string;
  contentClassName?: string;
}

export function ReportSection({
  title,
  icon: Icon,
  children,
  className,
  titleClassName,
  contentClassName
}: ReportSectionProps) {
  return (
    <Card className={cn('overflow-hidden transition-all duration-200', className)}>
      <CardHeader className="pb-2">
        <CardTitle className={cn("text-sm flex items-center gap-2", titleClassName)}>
          <Icon className="h-4 w-4" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className={cn(contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
}
