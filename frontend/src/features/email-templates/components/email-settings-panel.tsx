'use client';

import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Loader2, ChevronDown, ChevronRight, Mail, Star } from 'lucide-react';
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

export default function EmailSettingsPanel() {
  const [settings, setSettings] = useState<EmailSettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Template selection state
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
    let updated: string[];

    if (checked) {
      updated = [...current, category];
    } else {
      updated = current.filter((c) => c !== category);
    }

    startTransition(async () => {
      try {
        const result = await updateEmailSettings(updated, settings?.disabledEmailTypes || []);
        setSettings(result);
        toast.success('Email settings updated');
      } catch {
        toast.error('Failed to update email settings');
      }
    });
  };

  const handleEmailTypeToggle = (emailType: string, enabled: boolean) => {
    const currentDisabled = settings?.disabledEmailTypes || [];
    let updated: string[];

    if (enabled) {
      updated = currentDisabled.filter((t) => t !== emailType);
    } else {
      updated = [...currentDisabled, emailType];
    }

    startTransition(async () => {
      try {
        const result = await updateEmailSettings(
          settings?.enabledCategories ?? [],
          updated
        );
        setSettings(result);
        toast.success('Email settings updated');
      } catch {
        toast.error('Failed to update email settings');
      }
    });
  };

  // Get templates for a specific email type
  const getTemplatesForEmailType = (emailType: string): EmailTemplate[] => {
    return allTemplates.filter((t) => t.emailType === emailType);
  };

  // Get templates for a category (without specific email type)
  const getTemplatesForCategory = (category: string): EmailTemplate[] => {
    return allTemplates.filter((t) => t.category === category);
  };

  // Get current default template ID for an email type or category
  const getDefaultTemplateId = (emailType?: string, category?: string): number | null => {
    if (!defaults) return null;

    // Check org defaults first (by emailType)
    if (emailType) {
      const orgDefault = defaults.organizationDefaults.find(
        (t) => t.emailType === emailType
      );
      if (orgDefault) return orgDefault.id;

      const globalDefault = defaults.globalDefaults.find(
        (t) => t.emailType === emailType
      );
      if (globalDefault) return globalDefault.id;
    }

    // Fallback to category default
    if (category && defaults.byCategory[category]) {
      return defaults.byCategory[category].id;
    }

    return null;
  };

  const handleSetDefault = (templateId: string, emailType: string) => {
    startTransition(async () => {
      try {
        if (templateId === 'none') {
          // Find the current default and unset it
          const currentDefault = defaults?.organizationDefaults.find(
            (t) => t.emailType === emailType
          );
          if (currentDefault) {
            await unsetDefaultTemplate(currentDefault.id);
          }
        } else {
          await setDefaultTemplate(Number(templateId));
        }
        // Refresh defaults
        const newDefaults = await getDefaultTemplates();
        setDefaults(newDefaults);
        toast.success('Default template updated');
      } catch {
        toast.error('Failed to update default template');
      }
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 px-1">
      <p className="text-sm text-muted-foreground">
        Enable or disable email categories and choose the default template for each email type.
      </p>

      <div className="space-y-3">
        {ORG_MANAGEABLE_CATEGORIES.map((category) => {
          const enabled = isEnabled(category);
          const emailTypes = EMAIL_CATEGORY_EMAIL_TYPES[category] || [];
          const hasEmailTypes = emailTypes.length > 0;
          const isExpanded = expandedCategories.has(category);
          const categoryTemplates = getTemplatesForCategory(category);
          const templateCount = categoryTemplates.length;

          return (
            <div
              key={category}
              className={`rounded-lg border transition-colors ${enabled ? 'border-border bg-card' : 'border-border/50 bg-muted/30'}`}
            >
              {/* Category Header */}
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex flex-1 items-center gap-3 min-w-0">
                  <div
                    className={`flex items-center gap-2 min-w-0 ${hasEmailTypes && enabled ? 'cursor-pointer' : ''}`}
                    onClick={() => hasEmailTypes && enabled && toggleExpanded(category)}
                  >
                    {hasEmailTypes && enabled && (
                      isExpanded ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {EMAIL_TEMPLATE_CATEGORY_LABELS[category]}
                        </span>
                        {templateCount > 0 && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            {templateCount} {templateCount === 1 ? 'template' : 'templates'}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                        {EMAIL_CATEGORY_DESCRIPTIONS[category]}
                      </p>
                    </div>
                  </div>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={(checked) => handleToggle(category, checked)}
                  disabled={isPending}
                  className="shrink-0 ml-3"
                />
              </div>

              {/* Email Types (expanded) */}
              {enabled && hasEmailTypes && isExpanded && (
                <div className="border-t px-4 py-3">
                  <div className="space-y-3">
                    {emailTypes.map((type) => {
                      const typeEnabled = !isEmailTypeDisabled(type);
                      const typeTemplates = getTemplatesForEmailType(type);
                      const currentDefaultId = getDefaultTemplateId(type, category);
                      const hasMultipleTemplates = typeTemplates.length > 1;

                      return (
                        <div
                          key={type}
                          className={`rounded-md border px-3 py-2.5 transition-colors ${typeEnabled ? 'border-border/60 bg-background' : 'border-transparent bg-muted/40'}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <Mail className={`h-3.5 w-3.5 shrink-0 ${typeEnabled ? 'text-muted-foreground' : 'text-muted-foreground/50'}`} />
                              <span className={`text-sm ${!typeEnabled ? 'text-muted-foreground' : ''}`}>
                                {EMAIL_TYPE_LABELS[type] || type}
                              </span>
                            </div>
                            <Switch
                              checked={typeEnabled}
                              onCheckedChange={(checked) => handleEmailTypeToggle(type, checked)}
                              disabled={isPending}
                              className="shrink-0 scale-90"
                            />
                          </div>

                          {/* Default template selector */}
                          {typeEnabled && typeTemplates.length > 0 && (
                            <div className="mt-2 flex items-center gap-2 pl-5">
                              <Star className="h-3 w-3 shrink-0 text-amber-500" />
                              <span className="text-xs text-muted-foreground shrink-0">Default:</span>
                              {hasMultipleTemplates ? (
                                <Select
                                  value={currentDefaultId?.toString() || 'none'}
                                  onValueChange={(value) => handleSetDefault(value, type)}
                                  disabled={isPending}
                                >
                                  <SelectTrigger size="sm" className="h-7 text-xs flex-1 min-w-0">
                                    <SelectValue placeholder="Select default template" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="none">
                                      <span className="text-muted-foreground">No default (auto-select)</span>
                                    </SelectItem>
                                    {typeTemplates.map((tmpl) => (
                                      <SelectItem key={tmpl.id} value={tmpl.id.toString()}>
                                        {tmpl.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <span className="text-xs truncate">
                                  {typeTemplates[0].name}
                                  {typeTemplates[0].isDefault && (
                                    <Badge variant="outline" className="ml-1.5 text-[9px] px-1 py-0">Active</Badge>
                                  )}
                                </span>
                              )}
                            </div>
                          )}

                          {typeEnabled && typeTemplates.length === 0 && (
                            <p className="mt-1.5 pl-5 text-[11px] text-muted-foreground/70">
                              No custom templates — using system default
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
    </div>
  );
}
