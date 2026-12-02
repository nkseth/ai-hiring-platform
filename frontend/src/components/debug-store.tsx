'use client';

import { useEffect, useState } from 'react';
import { useCandidateProcessingStore } from '@/store/candidate-processing-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface DebugStoreProps {
  candidateId: number;
}

export function DebugStore({ candidateId }: DebugStoreProps) {
  const [isClient, setIsClient] = useState(false);
  const { processingCandidates, isConnected } = useCandidateProcessingStore();
  
  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return null;
  }
  
  const candidateProgress = processingCandidates.get(candidateId);

  return (
    <Card className="mb-4 border-yellow-200 bg-yellow-50">
      <CardHeader>
        <CardTitle className="text-sm text-yellow-800">Debug Store (Candidate {candidateId})</CardTitle>
        <CardDescription className="text-xs text-yellow-600">
          Connection: {isConnected ? 'Connected' : 'Disconnected'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {candidateProgress ? (
          <div className="text-xs space-y-1">
            <div><strong>Event Type:</strong> {candidateProgress.eventType}</div>
            <div><strong>Status:</strong> {candidateProgress.status || 'undefined'}</div>
            <div><strong>Progress:</strong> {candidateProgress.progress}%</div>
            <div><strong>Timestamp:</strong> {candidateProgress.timestamp}</div>
          </div>
        ) : (
          <div className="text-xs text-yellow-600">No progress data</div>
        )}
      </CardContent>
    </Card>
  );
}
