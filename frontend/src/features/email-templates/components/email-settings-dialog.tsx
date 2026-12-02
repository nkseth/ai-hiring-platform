'use client';

import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Loader2,
  ChevronDown,
  ChevronRight,
  Mail,
  Star,
  Settings
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  getEmailSettings,
  updateEmailSettings,
  getEmailTemplates,
  getDefaultTemplates,
  setDefaultTemplate,
  unsetDefaultTemplate,
  type EmailSettingsResponse,
  type EmailTemplate,
  type DefaultTemplatesResponse
} from '@/lib/actions/email-template';
import {
  ORG_MANAGEABLE_CATEGORIES,
  EMAIL_TEMPLATE_CATEGORY_LABELS,
  EMAIL_CATEGORY_DESCRIPTIONS,
  EMAIL_CATEGORY_EMAIL_TYPES,
  EMAIL_TYPE_LABELS,
  type EmailCategory
} from '../constants';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

// ── Inner panel ───────────────────────────────────────────────────────────────

function EmailSettingsContent() {
  const [settings, setSettings] = useState<EmailSettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const { t } = useTranslation();

  const [allTemplates, setAllTemplates] = useState<EmailTemplate[]>([]);
  const [defaults, setDefaults] = useState<DefaultTemplatesResponse | null>(null);

  useEffect(() => {
    Promise.all([
      getEmailSettings(),
      getEmailTemplates({ pageSize: 500 }),
      getDefaultTemplates()
    ]).then(([settingsData, templatesData, defaultsData]) => {
      setSettings(settingsData);
      setAllTemplates(templatesData?.data || []);
      setDefaults(defaultsData);
      setLoading(false);
    });
  }, []);

  const isEnabled = (category: EmailCategory) => {
    if (!settings) return false;
    return settings.enabledCategories.includes(category);
  };

  const isEmailTypeDisabled = (emailType: string) => {
    if (!settings) return false;
    return settings.disabledEmailTypes?.includes(emailType) ?? false;
  };

  const toggleExpanded = (category: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const handleToggle = (category: EmailCategory, checked: boolean) => {
    const current = settings?.enabledCategories ?? [];
    const updated = checked
      ? [...current, category]
      : current.filter((c) => c !== category);

    startTransition(async () => {
      try {
        const result = await updateEmailSettings(updated, settings?.disabledEmailTypes || []);
        setSettings(result);
        toast.success(t('emailTemplates.settings.title') + ' updated');
      } catch {
        toast.error(t('emailTemplates.error.updateFailed'));
      }
    });
  };

  const handleEmailTypeToggle = (emailType: string, enabled: boolean) => {
    const currentDisabled = settings?.disabledEmailTypes || [];
    const updated = enabled
      ? currentDisabled.filter((t) => t !== emailType)
      : [...currentDisabled, emailType];

    startTransition(async () => {
      try {
        const result = await updateEmailSettings(
          settings?.enabledCategories ?? [],
          updated
        );
        setSettings(result);
        toast.success(t('emailTemplates.settings.title') + ' updated');
      } catch {
        toast.error(t('emailTemplates.error.updateFailed'));
      }
    });
  };

  const getTemplatesForEmailType = (emailType: string): EmailTemplate[] =>
    allTemplates.filter((t) => t.emailType === emailType);

  const getDefaultTemplateId = (emailType: string): number | null => {
    if (!defaults) return null;
    const orgDefault = defaults.organizationDefaults.find((t) => t.emailType === emailType);
    if (orgDefault) return orgDefault.id;
    const globalDefault = defaults.globalDefaults.find((t) => t.emailType === emailType);
    if (globalDefault) return globalDefault.id;
    return null;
  };

  const handleSetDefault = (templateId: string, emailType: string) => {
    startTransition(async () => {
      try {
        if (templateId === 'none') {
          const currentDefault = defaults?.organizationDefaults.find(
            (t) => t.emailType === emailType
          );
          if (currentDefault) {
            await unsetDefaultTemplate(currentDefault.id);
          }
        } else {
          await setDefaultTemplate(Number(templateId));
        }
        const newDefaults = await getDefaultTemplates();
        setDefaults(newDefaults);
        toast.success(t('emailTemplates.success.updated'));
      } catch {
        toast.error(t('emailTemplates.error.updateFailed'));
      }
    });
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center py-12'>
        <Loader2 className='h-6 w-6 animate-spin text-muted-foreground' />
      </div>
    );
  }

  return (
    <div className='space-y-2'>
      <p className='mb-4 text-sm text-muted-foreground'>
        {t('emailTemplates.settings.description')}
      </p>

      {ORG_MANAGEABLE_CATEGORIES.map((category) => {
        const enabled = isEnabled(category);
        const emailTypes = EMAIL_CATEGORY_EMAIL_TYPES[category] || [];
        const hasEmailTypes = emailTypes.length > 0;
        const isExpanded = expandedCategories.has(category);

        return (
          <div
            key={category}
            className={`rounded-lg border transition-colors ${
              enabled ? 'border-border' : 'border-border/40 opacity-70'
            }`}
          >
            {/* Category header row */}
            <div className='flex items-center justify-between px-4 py-3'>
              <div
                className={cn(
                  'flex flex-1 items-center gap-2 min-w-0',
                  hasEmailTypes && enabled ? 'cursor-pointer' : ''
                )}
                onClick={() => hasEmailTypes && enabled && toggleExpanded(category)}
              >
                {hasEmailTypes && enabled && (
                  isExpanded
                    ? <ChevronDown className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                    : <ChevronRight className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                )}
                <div className='min-w-0'>
                  <div className='flex items-center gap-2'>
                    <span className='text-sm font-medium'>
                      {EMAIL_TEMPLATE_CATEGORY_LABELS[category]}
                    </span>
                    {!enabled && (
                      <Badge variant='outline' className='px-1.5 py-0 text-[10px] font-normal text-muted-foreground'>
                        {t('emailTemplates.settings.usingSystemDefault') || 'Using system default'}
                      </Badge>
                    )}
                  </div>
                  <p className='mt-0.5 truncate text-xs text-muted-foreground'>
                    {EMAIL_CATEGORY_DESCRIPTIONS[category]}
                  </p>
                </div>
              </div>
              <Switch
                checked={enabled}
                onCheckedChange={(checked) => handleToggle(category, checked)}
                disabled={isPending}
                className='ml-4 shrink-0'
              />
            </div>

            {/* Expanded email types */}
            {enabled && hasEmailTypes && isExpanded && (
              <div className='border-t px-4 pb-3 pt-2'>
                <div className='space-y-1.5'>
                  {emailTypes.map((type) => {
                    const typeEnabled = !isEmailTypeDisabled(type);
                    const typeTemplates = getTemplatesForEmailType(type);
                    const currentDefaultId = getDefaultTemplateId(type);
                    const hasMultipleTemplates = typeTemplates.length > 1;

                    return (
                      <div
                        key={type}
                        className={`rounded-md px-3 py-2 transition-colors ${
                          typeEnabled ? 'bg-muted/30' : 'bg-muted/10 opacity-60'
                        }`}
                      >
                        <div className='flex items-center justify-between gap-3'>
                          <div className='flex items-center gap-2 min-w-0'>
                            <Mail className='h-3 w-3 shrink-0 text-muted-foreground' />
                            <span className='text-sm truncate'>
                              {EMAIL_TYPE_LABELS[type] || type}
                            </span>
                          </div>
                          <Switch
                            checked={typeEnabled}
                            onCheckedChange={(checked) =>
                              handleEmailTypeToggle(type, checked)
                            }
                            disabled={isPending}
                            className='shrink-0 scale-90'
                          />
                        </div>

                        {/* Default template selector */}
                        {typeEnabled && typeTemplates.length > 0 && (
                          <div className='mt-1.5 flex items-center gap-2 pl-5'>
                            <Star className='h-3 w-3 shrink-0 text-amber-500' />
                            <span className='shrink-0 text-xs text-muted-foreground'>
                              {t('emailTemplates.settings.title')}:
                            </span>
                            {hasMultipleTemplates ? (
                              <Select
                                value={currentDefaultId?.toString() || 'none'}
                                onValueChange={(value) =>
                                  handleSetDefault(value, type)
                                }
                                disabled={isPending}
                              >
                                <SelectTrigger size='sm' className='h-6 flex-1 min-w-0 text-xs'>
                                   <SelectValue placeholder={t('emailTemplates.settings.title')} />
                                 </SelectTrigger>
                                 <SelectContent>
                                   <SelectItem value='none'>
                                     <span className='text-muted-foreground'>
                                       Auto-select
                                     </span>
                                   </SelectItem>
                                  {typeTemplates.map((tmpl) => (
                                    <SelectItem key={tmpl.id} value={tmpl.id.toString()}>
                                      {tmpl.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <span className='truncate text-xs'>
                                {typeTemplates[0].name}
                                {typeTemplates[0].isDefault && (
                                  <Badge
                                    variant='outline'
                                    className='ml-1.5 px-1 py-0 text-[9px]'
                                  >
                                    Active
                                  </Badge>
                                )}
                              </span>
                            )}
                          </div>
                        )}

                        {(!typeEnabled || typeTemplates.length === 0) && (
                          <p className='mt-1 pl-5 text-[11px] text-muted-foreground/70'>
                            {t('emailTemplates.settings.usingSystemDefault') || 'Using system default'}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}


// ── Dialog wrapper ────────────────────────────────────────────────────────────

export default function EmailSettingsDialog() {
  const { t } = useTranslation();
  
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant='outline' size='icon' aria-label='Email Settings'>
          <Settings className='h-4 w-4' />
        </Button>
      </DialogTrigger>
      <DialogContent className='flex h-[85vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-2xl'>
        <DialogHeader className='shrink-0 pb-4'>
          <DialogTitle className='text-xl font-semibold'>
            {t('emailTemplates.settings.title')}
          </DialogTitle>
          <p className='text-sm text-muted-foreground'>
            {t('emailTemplates.settings.description')}
          </p>
        </DialogHeader>

        {/* Scrollable content area — min-h-0 is required for flex children to scroll */}
        <div className='flex-1 min-h-0'>
          <ScrollArea className='h-full'>
            <div className='pr-4'>
              <EmailSettingsContent />
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
