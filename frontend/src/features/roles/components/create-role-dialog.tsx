'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Plus,
  Loader2,
  ChevronRight,
  ChevronLeft,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  createRole,
  type PermissionService,
  type PermissionAction
} from '@/lib/actions/rbac';
import { useTranslation } from '@/components/providers/i18n-provider';

const SERVICES: PermissionService[] = [
  'jobs',
  'job-request',
  'assessments',
  'bulk-actions',
  'email-templates',
  'organization',
  'members',
  'roles',
  'billing',
  'hiring-flows',
];

const formSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional()
});

type FormData = z.infer<typeof formSchema>;

interface CreateRoleDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CreateRoleDialog({
  open,
  onOpenChange
}: CreateRoleDialogProps) {
  const { t } = useTranslation();
  const [internalOpen, setInternalOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedPermissions, setSelectedPermissions] = useState<
    Record<PermissionService, PermissionAction[]>
  >(() => {
    const initial: Record<PermissionService, PermissionAction[]> = {} as Record<
      PermissionService,
      PermissionAction[]
    >;
    SERVICES.forEach((service) => {
      initial[service] = [];
    });
    return initial;
  });
  const [selectedScopes, setSelectedScopes] = useState<Record<PermissionService, 'all' | 'own'>>(() => {
    const initial: Record<PermissionService, 'all' | 'own'> = {} as Record<PermissionService, 'all' | 'own'>;
    SERVICES.forEach((service) => { initial[service] = 'own'; });
    return initial;
  });
  const router = useRouter();

  const isControlled = open !== undefined && onOpenChange !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const setIsOpen = isControlled ? onOpenChange! : setInternalOpen;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: ''
    }
  });

  const { isSubmitting } = form.formState;

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    if (!newOpen) {
      form.reset();
      setStep(1);
      const reset: Record<PermissionService, PermissionAction[]> = {} as Record<
        PermissionService,
        PermissionAction[]
      >;
      SERVICES.forEach((service) => {
        reset[service] = [];
      });
      setSelectedPermissions(reset);
      const resetScopes: Record<PermissionService, 'all' | 'own'> = {} as Record<PermissionService, 'all' | 'own'>;
      SERVICES.forEach((service) => { resetScopes[service] = 'own'; });
      setSelectedScopes(resetScopes);
    }
  };

  const togglePermission = (
    service: PermissionService,
    action: PermissionAction
  ) => {
    setSelectedPermissions((prev) => {
      const current = prev[service];
      const isAddingWrite = action === 'write' && !current.includes('write');
      const updated = current.includes(action)
        ? current.filter((a) => a !== action)
        : [...current, action];
      
      const newPermissions = { ...prev, [service]: updated };

      if (service === 'jobs' && isAddingWrite) {
        if (!newPermissions['assessments'].includes('read')) {
          newPermissions['assessments'] = [...newPermissions['assessments'], 'read'];
        }
        if (!newPermissions['hiring-flows'].includes('read')) {
          newPermissions['hiring-flows'] = [...newPermissions['hiring-flows'], 'read'];
        }
        if (!newPermissions['bulk-actions'].includes('read')) {
          newPermissions['bulk-actions'] = [...newPermissions['bulk-actions'], 'read'];
        }
      }

      return newPermissions;
    });
  };

  const SERVICE_CATEGORIES = {
    core: {
      label: t('roles.coreFeatures'),
      description: t('roles.coreFeaturesDesc'),
      services: ['jobs', 'job-request', 'assessments', 'hiring-flows'] as PermissionService[]
    },
    communication: {
      label: t('roles.communication'),
      description: t('roles.communicationDesc'),
      services: ['email-templates', 'bulk-actions'] as PermissionService[]
    },
    administration: {
      label: t('roles.administration'),
      description: t('roles.administrationDesc'),
      services: ['organization', 'members', 'roles', 'billing'] as PermissionService[]
    }
  };

  const selectAllInCategory = (category: keyof typeof SERVICE_CATEGORIES) => {
    const services = SERVICE_CATEGORIES[category].services;
    setSelectedPermissions((prev) => {
      const updated = { ...prev };
      services.forEach((service) => {
        updated[service] = ['read', 'write'];
      });
      return updated;
    });
  };

  const clearCategory = (category: keyof typeof SERVICE_CATEGORIES) => {
    const services = SERVICE_CATEGORIES[category].services;
    setSelectedPermissions((prev) => {
      const updated = { ...prev };
      services.forEach((service) => {
        updated[service] = [];
      });
      return updated;
    });
  };

  const toggleScope = (service: PermissionService) => {
    setSelectedScopes((prev) => ({
      ...prev,
      [service]: prev[service] === 'all' ? 'own' : 'all'
    }));
  };

  const getCategoryPermissions = (category: keyof typeof SERVICE_CATEGORIES) => {
    const services = SERVICE_CATEGORIES[category].services;
    let readCount = 0;
    let writeCount = 0;
    services.forEach((service) => {
      if (selectedPermissions[service].includes('read')) readCount++;
      if (selectedPermissions[service].includes('write')) writeCount++;
    });
    return { readCount, writeCount, total: services.length };
  };

  const canProceedToStep2 = form.watch('name')?.length >= 2;

  const onSubmit = async (values: FormData) => {
    try {
      const permissions = Object.entries(selectedPermissions)
        .filter(([, actions]) => actions.length > 0)
        .map(([service, actions]) => ({
          service: service as PermissionService,
          actions: actions as PermissionAction[],
          scope: selectedScopes[service as PermissionService]
        }));

      if (permissions.length === 0) {
        toast.error(t('roles.selectPermissionError'));
        return;
      }

      const result = await createRole({
        name: values.name,
        description: values.description,
        permissions
      });

      if (!result.success) {
        toast.error(result.error || t('roles.failedToCreateRole'));
        return;
      }

      toast.success(t('roles.roleCreatedSuccess'));
      handleOpenChange(false);
      router.refresh();
    } catch (error: any) {
      toast.error(error.message || t('roles.failedToCreateRole'));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className='mr-2 h-4 w-4' />
          {t('roles.addRole')}
        </Button>
      </DialogTrigger>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[56vw]'>
        <DialogHeader className='flex-shrink-0 space-y-4 pb-4'>
          <div>
            <DialogTitle className='text-xl font-semibold'>
              {t('roles.createNewRole')}
            </DialogTitle>
            <p className='mt-1 text-sm text-muted-foreground'>
              {step === 1 ? t('roles.defineRoleDetails') : t('roles.setPermissions')}
            </p>
          </div>

          <div className='flex items-center'>
            {[t('roles.details'), t('roles.permissions')].map((label, i) => {
              const currentStepIndex = step - 1;
              return (
                <div key={label} className='flex items-center'>
                  <div className='flex items-center gap-2'>
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-all ${
                        i === currentStepIndex
                          ? 'border-primary bg-primary text-primary-foreground'
                          : i < currentStepIndex
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-muted-foreground/30 bg-muted text-muted-foreground'
                      }`}
                    >
                      {i < currentStepIndex ? (
                        <CheckCircle2 className='h-4 w-4' />
                      ) : (
                        i + 1
                      )}
                    </div>
                    <span
                      className={`text-sm ${
                        i === currentStepIndex
                          ? 'font-semibold'
                          : i < currentStepIndex
                            ? 'font-medium text-primary'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                  {i < 1 && (
                    <div
                      className={`mx-3 h-px w-12 transition-colors ${
                        i < currentStepIndex ? 'bg-primary' : 'bg-border'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </DialogHeader>

        <div className='flex-1 overflow-y-auto px-1'>
          {step === 1 ? (
            <div className='space-y-6 animate-in fade-in zoom-in-95 duration-200 px-1'>
              <Form {...form}>
                <form className='space-y-5'>
                  <FormField
                    control={form.control}
                    name='name'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className='text-sm font-semibold'>{t('roles.roleName')} <span className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('roles.namePlaceholder')}
                            {...field}
                            className='h-10 text-sm shadow-sm transition-colors focus:ring-2'
                          />
                        </FormControl>
                        <p className='text-muted-foreground text-[11px] mt-1.5 font-medium'>
                          {t('roles.nameHint')}
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='description'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className='text-sm font-semibold'>{t('roles.descriptionLabel')} <span className="text-muted-foreground font-normal text-xs ml-1">({t('roles.optional')})</span></FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t('roles.descriptionPlaceholder')}
                            {...field}
                            value={field.value || ''}
                            rows={3}
                            className='text-sm shadow-sm transition-colors focus:ring-2 resize-none'
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </form>
              </Form>
            </div>
          ) : (
            <div className='space-y-6 animate-in fade-in zoom-in-95 duration-200 px-1'>
              <div className='flex items-center gap-2 text-[12px] text-muted-foreground mb-4 bg-muted/40 p-2.5 rounded-lg'>
                <Users className='h-3.5 w-3.5 shrink-0 text-primary/70' />
                <span><strong>{t('roles.read')}</strong> {t('roles.permissionHint').split('.')[0]}. <strong>{t('roles.write')}</strong> {t('roles.permissionHint').split('.')[1]}. <strong>{t('roles.all')}</strong> {t('roles.permissionHint').split('.')[2]}.</span>
              </div>

              {Object.entries(SERVICE_CATEGORIES).map(([key, category]) => {
                const perms = getCategoryPermissions(key as keyof typeof SERVICE_CATEGORIES);
                const allSelected = perms.readCount === perms.total && perms.writeCount === perms.total;
                const someSelected = perms.readCount > 0 || perms.writeCount > 0;

                return (
                  <div key={key} className='space-y-3 mb-6'>
                    <div className='flex items-center justify-between pb-2 border-b/60'>
                      <div>
                        <h3 className='text-sm font-semibold text-foreground'>{category.label}</h3>
                      </div>
                      <div className='flex items-center space-x-3'>
                        {someSelected && !allSelected && (
                          <span className='text-[11px] text-amber-600 font-medium'>
                            {perms.readCount + perms.writeCount}/{perms.total * 2} {t('roles.selected')}
                          </span>
                        )}
                        {allSelected && (
                          <span className='text-[11px] text-emerald-600 font-medium flex items-center gap-1'>
                            <CheckCircle2 className='w-3 h-3' />
                            {t('roles.allSelected')}
                          </span>
                        )}
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          onClick={() => allSelected ? clearCategory(key as keyof typeof SERVICE_CATEGORIES) : selectAllInCategory(key as keyof typeof SERVICE_CATEGORIES)}
                          className='h-6 px-2 text-[11px] font-semibold hover:bg-muted'
                        >
                          {allSelected ? t('roles.clearAll') : t('roles.selectAll')}
                        </Button>
                      </div>
                    </div>

                    <div className='flex flex-col gap-2'>
                      {category.services.map((service) => (
                        <div
                          key={service}
                          className='flex items-center justify-between rounded-lg bg-muted/30 p-2.5 hover:bg-muted/60 transition-colors'
                        >
                          <span className='font-medium capitalize text-[13px]'>
                            {service.replace(/-/g, ' ')}
                          </span>
                          <div className='flex items-center gap-3'>
                            <label className='flex items-center space-x-1.5 cursor-pointer'>
                              <Checkbox
                                className='h-3.5 w-3.5 rounded-sm data-[state=checked]:bg-primary'
                                checked={selectedPermissions[service].includes('read')}
                                onCheckedChange={() => togglePermission(service, 'read')}
                              />
                              <span className='text-[11px] font-medium text-muted-foreground uppercase'>{t('roles.read')}</span>
                            </label>
                            <label className='flex items-center space-x-1.5 cursor-pointer'>
                              <Checkbox
                                className='h-3.5 w-3.5 rounded-sm data-[state=checked]:bg-primary'
                                checked={selectedPermissions[service].includes('write')}
                                onCheckedChange={() => togglePermission(service, 'write')}
                              />
                              <span className='text-[11px] font-medium text-muted-foreground uppercase'>{t('roles.write')}</span>
                            </label>
                            <div className='w-px h-3.5 bg-border/60' />
                            <label className={`flex items-center space-x-1.5 ${selectedPermissions[service].length === 0 ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}>
                              <Checkbox
                                className='h-3.5 w-3.5 rounded-sm data-[state=checked]:bg-primary'
                                checked={selectedScopes[service] === 'all'}
                                disabled={selectedPermissions[service].length === 0}
                                onCheckedChange={() => toggleScope(service)}
                              />
                              <span className='text-[11px] font-medium text-muted-foreground uppercase'>{t('roles.all')}</span>
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className='h-px bg-border my-4' />

        <div className='flex flex-shrink-0 justify-between pt-2 pb-4'>
          <Button
            type='button'
            variant='outline'
            onClick={step === 1 ? () => handleOpenChange(false) : () => setStep(1)}
            className='min-w-[100px]'
          >
            {step === 1 ? (
              t('roles.cancel')
            ) : (
              <>
                <ChevronLeft className='mr-2 h-4 w-4' />
                {t('roles.back')}
              </>
            )}
          </Button>

          {step === 1 ? (
            <Button
              type='button'
              onClick={() => {
                if (canProceedToStep2) {
                  setStep(2);
                } else {
                  form.trigger('name');
                }
              }}
              className='min-w-[100px]'
            >
              {t('roles.next')}
              <ChevronRight className='ml-2 h-4 w-4' />
            </Button>
          ) : (
            <Button
              type='submit'
              onClick={form.handleSubmit(onSubmit)}
              disabled={isSubmitting}
              className='min-w-[120px]'
            >
              {isSubmitting ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  {t('roles.creating')}
                </>
              ) : (
                t('roles.createRole')
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
