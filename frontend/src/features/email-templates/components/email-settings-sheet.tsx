'use client';

import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import EmailSettingsPanel from './email-settings-panel';

export default function EmailSettingsSheet() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant='outline' size='icon'>
          <Settings className='h-4 w-4' />
        </Button>
      </SheetTrigger>
      <SheetContent className='w-full overflow-y-auto sm:max-w-lg'>
        <SheetHeader className='px-1'>
          <SheetTitle>Email Settings</SheetTitle>
          <SheetDescription>
            Configure which email categories are enabled for your organization and select default templates.
          </SheetDescription>
        </SheetHeader>
        <div className='py-5'>
          <EmailSettingsPanel />
        </div>
      </SheetContent>
    </Sheet>
  );
}
