'use client';

import { useEffect, useState } from 'react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, SettingsIcon, FileText, Shield } from 'lucide-react';
import { getSettings, Settings } from '@/lib/actions/admin/setting';
import { PrivacySettings } from './privacy-setting';
import { QuoteSettings } from './quote-setting';
import { TermsSettings } from './terms-setting';

export function SettingsViewPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const result = await getSettings();
        if (result.error) {
          setError(result.error);
        } else {
          setSettings(result.data || null);
        }
      } catch (err) {
        setError('Failed to load settings');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, []);

  if (isLoading) {
    return (
      <div className='space-y-6'>
        <div className='space-y-4'>
          <Skeleton className='h-8 w-48' />
          <Skeleton className='h-10 w-full max-w-md' />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className='h-6 w-48' />
            <Skeleton className='h-4 w-96' />
          </CardHeader>
          <CardContent>
            <div className='space-y-4'>
              <Skeleton className='h-10 w-full' />
              <Skeleton className='h-32 w-full' />
              <Skeleton className='ml-auto h-10 w-24' />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className='mb-8 space-y-6'>
      <Tabs defaultValue='general' className='w-full'>
        <TabsList className=''>
          <TabsTrigger value='general' className='flex items-center gap-2'>
            <SettingsIcon className='h-4 w-4' />
            General
          </TabsTrigger>
          <TabsTrigger value='terms' className='flex items-center gap-2'>
            <FileText className='h-4 w-4' />
            Terms
          </TabsTrigger>
          <TabsTrigger value='privacy' className='flex items-center gap-2'>
            <Shield className='h-4 w-4' />
            Privacy
          </TabsTrigger>
        </TabsList>

        <TabsContent value='general' className='mt-6'>
          <Card>
            <CardContent className='pt-6'>
              <QuoteSettings
                initialQuote={settings?.quote}
                initialQuotedBy={settings?.quotedBy}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value='terms' className='mt-6'>
          <Card>
            <CardContent className='pt-6'>
              <TermsSettings initialTerms={settings?.terms} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value='privacy' className='mt-6'>
          <Card>
            <CardContent className='pt-6'>
              <PrivacySettings initialPrivacy={settings?.privacy} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
