'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { updateSettings } from '@/lib/actions/admin/setting';
import { HTMLEditor } from '@/components/html-editor';

interface TermsSettingsProps {
  initialTerms?: string;
}

export function TermsSettings({ initialTerms = '' }: TermsSettingsProps) {
  const [terms, setTerms] = useState(initialTerms);
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const result = await updateSettings({ terms });
      if (result.error) {
        toast('Error updating terms of service: ' + result.error);
      } else {
        toast('Terms of service updated successfully');
      }
    } catch (error) {
      toast('Failed to update terms of service');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='space-y-6'>
      <div className='space-y-4'>
        <div>
          <h3 className='text-lg font-medium'>Terms of Service</h3>
          <p className='text-muted-foreground text-sm'>
            Define the rules and regulations for using your service
          </p>
        </div>

        <HTMLEditor
          value={terms}
          onChange={setTerms}
          placeholder='Enter your terms of service...'
          minHeight='500px'
        />
      </div>

      <div className='flex justify-end'>
        <Button onClick={handleSave} disabled={isLoading}>
          {isLoading && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
          Save Terms of Service
        </Button>
      </div>
    </div>
  );
}
