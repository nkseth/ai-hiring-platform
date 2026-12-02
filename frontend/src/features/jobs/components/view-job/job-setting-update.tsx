'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Loader2, Save } from 'lucide-react';
import { updateJobSettings } from '@/lib/actions/job';
import { toast } from 'sonner';


interface JobSetting {
  id: number;
  jobId: number;
  settingType: string;
  autoPassScore: number;
  autoStartProgress: boolean;
}

interface JobSettingsUpdateDialogProps {
  jobId: number;
  jobSettings: JobSetting[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate?: () => void;
}

export function JobSettingsUpdateDialog({
  jobId,
  jobSettings,
  open,
  onOpenChange,
  onUpdate
}: JobSettingsUpdateDialogProps) {

  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({
    sourcingAutoProgress: false,
    sourcingThreshold: '',
    screeningAutoProgress: false,
    screeningThreshold: '',
    assessmentAutoProgress: false,
    assessmentThreshold: '',
    InterviewAutoProgress: false,
    InterviewThreshold: '',
    offerAutoProgress: false,
    hiringAutoProgress: false,
  });

  // Initialize settings from jobSettings prop
  useEffect(() => {
    if (jobSettings && jobSettings.length > 0) {
      const sourcingSetting = jobSettings.find(s => s.settingType === 'SOURCING');
      const screeningSetting = jobSettings.find(s => s.settingType === 'SCREENING');
      const interviewSetting = jobSettings.find(s => s.settingType === 'INTERVIEW');
      const offerSetting = jobSettings.find(s => s.settingType === 'OFFER');
      const hiringSetting = jobSettings.find(s => s.settingType === 'HIRING');

      setSettings({
        sourcingAutoProgress: sourcingSetting?.autoStartProgress || false,
        sourcingThreshold: sourcingSetting?.autoPassScore?.toString() || '',
        screeningAutoProgress: screeningSetting?.autoStartProgress || false,
        screeningThreshold: screeningSetting?.autoPassScore?.toString() || '',
        assessmentAutoProgress: false, // Not in current schema
        assessmentThreshold: '',
        InterviewAutoProgress: interviewSetting?.autoStartProgress || false,
        InterviewThreshold: interviewSetting?.autoPassScore?.toString() || '',
        offerAutoProgress: offerSetting?.autoStartProgress || false,
        hiringAutoProgress: hiringSetting?.autoStartProgress || false,
      });
    }
  }, [jobSettings]);

  const handleSwitchChange = (field: string) => (checked: boolean) => {
    setSettings(prev => ({
      ...prev,
      [field]: checked,
      // Clear threshold if auto progress is turned off
      ...(field.includes('AutoProgress') && !checked && {
        [field.replace('AutoProgress', 'Threshold')]: ''
      })
    }));
  };

  const handleThresholdChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow numbers
    if (value === '' || /^\d+$/.test(value)) {
      // Ensure value is between 0 and 100
      const numValue = parseInt(value);
      if (value === '' || (numValue >= 0 && numValue <= 100)) {
        setSettings(prev => ({
          ...prev,
          [field]: value
        }));
      }
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      // Convert string thresholds to numbers, default to 0 if empty
      const settingData = {
        sourcingAutoProgress: settings.sourcingAutoProgress,
        sourcingThreshold: settings.sourcingAutoProgress 
          ? parseInt(settings.sourcingThreshold) || 0 
          : 0,
        screeningAutoProgress: settings.screeningAutoProgress,
        screeningThreshold: settings.screeningAutoProgress 
          ? parseInt(settings.screeningThreshold) || 0 
          : 0,
        assessmentAutoProgress: settings.assessmentAutoProgress,
        assessmentThreshold: settings.assessmentAutoProgress 
          ? parseInt(settings.assessmentThreshold) || 0 
          : 0,
        InterviewAutoProgress: settings.InterviewAutoProgress,
        InterviewThreshold: settings.InterviewAutoProgress 
          ? parseInt(settings.InterviewThreshold) || 0 
          : 0,
        offerAutoProgress: settings.offerAutoProgress,
        hiringAutoProgress: settings.hiringAutoProgress,
      };

      const result = await updateJobSettings(jobId, settingData);

      if (result.success) {
        toast(result.message);
        onUpdate?.();
        onOpenChange(false);
      } else {
        toast(result.message);
      }
    } catch (error) {
       toast("Failed to update job settings");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-hidden sm:max-w-[600px]'>
        <DialogHeader>
          <DialogTitle>Update Job Settings</DialogTitle>
          <DialogDescription>
            Configure auto-progression and threshold settings for each stage
          </DialogDescription>
        </DialogHeader>

        <div className='max-h-[60vh] space-y-6 overflow-y-auto pr-2'>
          {/* Sourcing Settings */}
          <div className='space-y-4'>
            <h3 className='font-semibold text-lg'>Sourcing</h3>
            <div className='space-y-4 pl-4'>
              <div className='flex items-center justify-between space-x-2'>
                <Label htmlFor='sourcing-auto' className='flex-1'>
                  Auto Progress
                </Label>
                <Switch
                  id='sourcing-auto'
                  checked={settings.sourcingAutoProgress}
                  onCheckedChange={handleSwitchChange('sourcingAutoProgress')}
                />
              </div>
              {settings.sourcingAutoProgress && (
                <div className='space-y-2'>
                  <Label htmlFor='sourcing-threshold'>
                    Threshold (0-100%)
                  </Label>
                  <Input
                    id='sourcing-threshold'
                    type='text'
                    placeholder='Enter threshold value'
                    value={settings.sourcingThreshold}
                    onChange={handleThresholdChange('sourcingThreshold')}
                  />
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Screening Settings */}
          <div className='space-y-4'>
            <h3 className='font-semibold text-lg'>Screening</h3>
            <div className='space-y-4 pl-4'>
              <div className='flex items-center justify-between space-x-2'>
                <Label htmlFor='screening-auto' className='flex-1'>
                  Auto Progress
                </Label>
                <Switch
                  id='screening-auto'
                  checked={settings.screeningAutoProgress}
                  onCheckedChange={handleSwitchChange('screeningAutoProgress')}
                />
              </div>
              {settings.screeningAutoProgress && (
                <div className='space-y-2'>
                  <Label htmlFor='screening-threshold'>
                    Threshold (0-100%)
                  </Label>
                  <Input
                    id='screening-threshold'
                    type='text'
                    placeholder='Enter threshold value'
                    value={settings.screeningThreshold}
                    onChange={handleThresholdChange('screeningThreshold')}
                  />
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Assessment Settings */}
          <div className='space-y-4'>
            <h3 className='font-semibold text-lg'>Assessment</h3>
            <div className='space-y-4 pl-4'>
              <div className='flex items-center justify-between space-x-2'>
                <Label htmlFor='assessment-auto' className='flex-1'>
                  Auto Progress
                </Label>
                <Switch
                  id='assessment-auto'
                  checked={settings.assessmentAutoProgress}
                  onCheckedChange={handleSwitchChange('assessmentAutoProgress')}
                />
              </div>
              {settings.assessmentAutoProgress && (
                <div className='space-y-2'>
                  <Label htmlFor='assessment-threshold'>
                    Threshold (0-100%)
                  </Label>
                  <Input
                    id='assessment-threshold'
                    type='text'
                    placeholder='Enter threshold value'
                    value={settings.assessmentThreshold}
                    onChange={handleThresholdChange('assessmentThreshold')}
                  />
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Interview Settings */}
          <div className='space-y-4'>
            <h3 className='font-semibold text-lg'>Interview</h3>
            <div className='space-y-4 pl-4'>
              <div className='flex items-center justify-between space-x-2'>
                <Label htmlFor='interview-auto' className='flex-1'>
                  Auto Progress
                </Label>
                <Switch
                  id='interview-auto'
                  checked={settings.InterviewAutoProgress}
                  onCheckedChange={handleSwitchChange('InterviewAutoProgress')}
                />
              </div>
              {settings.InterviewAutoProgress && (
                <div className='space-y-2'>
                  <Label htmlFor='interview-threshold'>
                    Threshold (0-100%)
                  </Label>
                  <Input
                    id='interview-threshold'
                    type='text'
                    placeholder='Enter threshold value'
                    value={settings.InterviewThreshold}
                    onChange={handleThresholdChange('InterviewThreshold')}
                  />
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Offer Settings */}
          <div className='space-y-4'>
            <h3 className='font-semibold text-lg'>Offer</h3>
            <div className='space-y-4 pl-4'>
              <div className='flex items-center justify-between space-x-2'>
                <Label htmlFor='offer-auto' className='flex-1'>
                  Auto Progress
                </Label>
                <Switch
                  id='offer-auto'
                  checked={settings.offerAutoProgress}
                  onCheckedChange={handleSwitchChange('offerAutoProgress')}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Hiring Settings */}
          <div className='space-y-4'>
            <h3 className='font-semibold text-lg'>Hiring</h3>
            <div className='space-y-4 pl-4'>
              <div className='flex items-center justify-between space-x-2'>
                <Label htmlFor='hiring-auto' className='flex-1'>
                  Auto Progress
                </Label>
                <Switch
                  id='hiring-auto'
                  checked={settings.hiringAutoProgress}
                  onCheckedChange={handleSwitchChange('hiringAutoProgress')}
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant='outline'
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                Saving...
              </>
            ) : (
              <>
                <Save className='mr-2 h-4 w-4' />
                Save Changes
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}