'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { updateSettings } from '@/lib/actions/admin/setting';
import { toast } from 'sonner';

interface QuoteSettingsProps {
  initialQuote?: string;
  initialQuotedBy?: string;
}

export function QuoteSettings({
  initialQuote = '',
  initialQuotedBy = ''
}: QuoteSettingsProps) {
  const [quote, setQuote] = useState(initialQuote);
  const [quotedBy, setQuotedBy] = useState(initialQuotedBy);
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const result = await updateSettings({ quote, quotedBy });
      if (result.error) {
        toast('Error updating quote settings: ' + result.error);
      } else {
        toast('Quote settings updated successfully');
      }
    } catch (error) {
      toast('Failed to update quote settings');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='space-y-6'>
      <div className='space-y-4'>
        <div>
          <h3 className='text-lg font-medium'>Quote Management</h3>
          <p className='text-muted-foreground text-sm'>
            Manage inspirational quotes and their attributions
          </p>
        </div>

        <div className='grid gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='quote'>Quote Text</Label>
            <Input
              id='quote'
              placeholder='Enter an inspirational quote...'
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className='min-h-[80px]'
            />
            <p className='text-muted-foreground text-sm'>
              The main quote text that will be displayed
            </p>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='quotedBy'>Attribution</Label>
            <Input
              id='quotedBy'
              placeholder='Enter the author or source...'
              value={quotedBy}
              onChange={(e) => setQuotedBy(e.target.value)}
            />
            <p className='text-muted-foreground text-sm'>
              Who said or wrote this quote
            </p>
          </div>
        </div>
      </div>

      <div className='flex justify-end'>
        <Button onClick={handleSave} disabled={isLoading}>
          {isLoading && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
          Save Quote Settings
        </Button>
      </div>
    </div>
  );
}
