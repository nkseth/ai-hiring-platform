'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { updateSettings } from '@/lib/actions/admin/setting';
import { HTMLEditor } from '@/components/html-editor';

interface PrivacySettingsProps {
  initialPrivacy?: string;
}

export function PrivacySettings({ initialPrivacy = '' }: PrivacySettingsProps) {
  const [privacy, setPrivacy] = useState(initialPrivacy);
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const result = await updateSettings({ privacy });
      if (result.error) {
        toast('Error updating privacy policy: ' + result.error);
      } else {
        toast('Privacy policy updated successfully');
      }
    } catch (error) {
      toast('Failed to update privacy policy');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='space-y-6'>
      <div className='space-y-4'>
        <div>
          <h3 className='text-lg font-medium'>Privacy Policy</h3>
          <p className='text-muted-foreground text-sm'>
            Explain how you collect, use, and protect user data
          </p>
        </div>

        <HTMLEditor
          value={privacy}
          onChange={setPrivacy}
          placeholder='Enter your privacy policy...'
          minHeight='500px'
        />
      </div>

      <div className='flex justify-end'>
        <Button onClick={handleSave} disabled={isLoading}>
          {isLoading && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
          Save Privacy Policy
        </Button>
      </div>
    </div>
  );
}
