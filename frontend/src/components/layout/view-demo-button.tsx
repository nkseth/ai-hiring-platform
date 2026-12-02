'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useSession } from 'next-auth/react';
import { useTranslation } from '@/components/providers/i18n-provider';
import { DemoDialog } from '@/components/layout/demo-dialog';
import { usePathname } from 'next/navigation';
import { Play } from 'lucide-react';

export function ViewDemoButton() {
  const { data } = useSession();
  const { t } = useTranslation();
  const [showDemo, setShowDemo] = useState(false);
  const pathname = usePathname();

  const user: any = data?.user;

  // Check if we should show the demo
  useEffect(() => {
    // Show demo if:
    // 1. User is authenticated
    // 2. firstDemoDone is false
    // 3. On dashboard page
    if (user && !user.firstDemoDone && pathname === '/dashboard') {
      setShowDemo(true);
    }
  }, [user, pathname]);

  const handleFinishDemo = () => {
    setShowDemo(false);
  };

  if (!user) {
    return null;
  }

  return (
    <>
      <Button onClick={() => setShowDemo(true)} size={'sm'}>
        <Play className='h-4 w-4' />
        {t('demo.viewDemo')}
      </Button>

      {/* Demo Dialog */}
      <DemoDialog
        open={showDemo}
        onOpenChange={() => { }} // Controlled by internal state
        onFinish={handleFinishDemo}
      />
    </>
  );
}