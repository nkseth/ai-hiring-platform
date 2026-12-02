'use client';

import type React from 'react';

import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogLargeContent,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Building, CreditCard } from 'lucide-react';

import { getOrganizationAnalytics } from '@/lib/actions/admin/admin-organization';
import { Organization } from '../admin-organizations-table/columns';
import { OrganizationInfo } from './organization-info';
import { CreditAllocation } from './credit-allocate';


interface OrganizationViewDialogProps {
  organization: Organization;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function OrganizationViewDialog({
  organization,
  children,
  open,
  onOpenChange
}: OrganizationViewDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = open !== undefined && onOpenChange !== undefined;
  const dialogOpen = isControlled ? open : internalOpen;
  const setDialogOpen = isControlled ? onOpenChange : setInternalOpen;

  // State for analytics data
  const [analytics, setAnalytics] = useState<any>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Normalized analytics data: API returns { success, message, data } so support both shapes
  const analyticsData = analytics?.data ?? analytics;

  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const result = await getOrganizationAnalytics(organization.id);
      setAnalytics(result);
    } catch (error) {
      // Handle error silently
    } finally {
      setLoadingAnalytics(false);
    }
  }, [organization.id]);

  // Fetch analytics when dialog opens
  useEffect(() => {
    if (dialogOpen && organization.id) {
      fetchAnalytics();
    }
  }, [dialogOpen, organization.id, fetchAnalytics]);

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogLargeContent 
        className='overflow-hidden p-6'
        onInteractOutside={(e) => e.preventDefault()}
      >
        <div className='flex flex-col h-full min-h-0'>
          <DialogHeader className='px-6 py-4 border-b'>
            <DialogTitle className='flex items-center gap-2'>
              <Building className='h-5 w-5' />
              {organization.name}
            </DialogTitle>
            <DialogDescription>
              Organization details, analytics, and credit management
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className='flex-1 px-6 py-4 min-h-0'>
            <Tabs defaultValue="details" className='w-full'>
              <TabsList className='grid w-full grid-cols-2 mb-6'>
                <TabsTrigger value="details" className='flex items-center gap-2'>
                  <Building className='h-4 w-4' />
                  Details
                </TabsTrigger>
                <TabsTrigger value="credits" className='flex items-center gap-2'>
                  <CreditCard className='h-4 w-4' />
                  Credit Allotment
                </TabsTrigger>
              </TabsList>

              <TabsContent value="details" className='space-y-8'>
                <OrganizationInfo
                  organization={organization}
                  analyticsData={analyticsData}
                  loadingAnalytics={loadingAnalytics}
                  onRefresh={fetchAnalytics}
                />
              </TabsContent>

              <TabsContent value="credits" className='space-y-6'>
                <CreditAllocation
                  organization={organization}
                  analyticsData={analyticsData}
                  onRefresh={fetchAnalytics}
                />
              </TabsContent>
            </Tabs>
          </ScrollArea>
        </div>
      </DialogLargeContent>
    </Dialog>
  );
}