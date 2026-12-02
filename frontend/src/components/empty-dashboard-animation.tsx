'use client';

import Lottie from 'lottie-react';
import animationData from '../../public/dashboard.json';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';

interface EmptyDashboardAnimationProps {
  className?: string;
}

export function EmptyDashboardAnimation({ className }: EmptyDashboardAnimationProps) {
  return (
    <Card className={className}>
      <CardHeader className="space-y-2">
        <CardTitle className="text-xl font-semibold">Daily Hiring Metrics</CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          No activity to display yet
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center py-8">
        <Lottie 
          animationData={animationData} 
          loop={true}
          className="w-full max-w-sm"
        />
        <div className="text-center space-y-2 mt-4">
          <h3 className="text-lg font-semibold">No Data Yet</h3>
          <p className="text-sm text-muted-foreground max-w-md">
            Start by posting your first job to see your dashboard come to life!
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
