'use client';

import { Badge } from '@/components/ui/badge';

interface IdConverterProps {
  id: number;
  className?: string;
}

/**
 * Converts a numeric ID to a 4-character alphanumeric identifier
 * Uses base-36 encoding with padding and ensures consistent length
 */
function convertIdToAlphanumeric(id: number): string {
  // Convert to base-36 (0-9, a-z) and pad to 4 characters
  const base36 = id.toString(36).toUpperCase();
  
  // If less than 4 characters, pad with leading zeros
  if (base36.length < 4) {
    return base36.padStart(4, '0');
  }
  
  // If more than 4 characters, take last 4 to maintain consistency
  if (base36.length > 4) {
    return base36.slice(-4);
  }
  
  return base36;
}

export function IdConverter({ 
  id, 
  className = ''
}: IdConverterProps) {
  const alphanumericId = convertIdToAlphanumeric(id);
  
  return (
    <Badge 
      variant="outline" 
      className={`font-mono text-medium px-2 py-1 ${className}`}
    >
      {alphanumericId}
    </Badge>
  );
}

// Export the conversion function for use elsewhere
export { convertIdToAlphanumeric };
