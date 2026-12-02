'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import type { Role } from '@/lib/actions/rbac';
import { Shield, Users, Clock, FileText } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useTranslation } from '@/components/providers/i18n-provider';

interface ViewRoleDialogProps {
  role: Role;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ViewRoleDialog({
  role,
  open,
  onOpenChange
}: ViewRoleDialogProps) {
  const { t } = useTranslation();
  const permissions = role.permissions || [];
  const services = Array.from(new Set(permissions.map((p) => p.service)));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] sm:max-w-[600px] overflow-hidden flex flex-col'>
        <DialogHeader className='flex-shrink-0 space-y-4 pb-4'>
          <div>
            <DialogTitle className='text-xl font-semibold flex items-center gap-2'>
              <Shield className='h-5 w-5 text-primary' />
              {role.name}
              {role.isGlobal && <Badge variant='secondary' className="ml-2 font-medium">{t('roles.globalRole')}</Badge>}
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className='flex-1 overflow-y-auto px-1 space-y-6'>
          {role.description && (
            <div className='flex items-start gap-3 bg-muted/40 p-4 rounded-xl'>
              <FileText className='text-primary/70 mt-0.5 h-4 w-4 shrink-0' />
              <div>
                <p className='text-sm font-semibold text-foreground mb-1'>
                  {t('roles.descriptionLabel')}
                </p>
                <p className='text-[13px] text-muted-foreground leading-relaxed'>{role.description}</p>
              </div>
            </div>
          )}

          <div>
            <p className='text-sm font-semibold text-foreground mb-3'>
              {t('roles.permissionsList')}
            </p>
            <div className='flex flex-col gap-3'>
              {services.map((service) => {
                const servicePermissions = permissions.filter(
                  (p) => p.service === service
                );
                const actions = servicePermissions.flatMap((p) => p.actions);
                return (
                  <div key={service} className='flex items-center justify-between rounded-lg bg-muted/30 p-2.5 hover:bg-muted/60 transition-colors'>
                    <span className='font-medium capitalize text-[13px]'>{service.replace(/-/g, ' ')}</span>
                    <div className='flex flex-wrap gap-1.5 justify-end'>
                      {actions.map((action) => (
                        <Badge key={action} variant='secondary' className='text-[10px] uppercase font-bold px-2 py-0 border-0'>
                          {action}
                        </Badge>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className='h-px bg-border my-4' />

        <div className='flex flex-shrink-0 items-center justify-between pt-2 pb-4'>
          <div className='text-muted-foreground flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-[11px] font-medium'>
            <div className='flex items-center gap-1.5'>
              <Clock className='h-3.5 w-3.5' />
              <span>{t('roles.created')} {role.createdAt ? formatDistanceToNow(new Date(role.createdAt), { addSuffix: true }) : 'N/A'}</span>
            </div>
            {role.updatedAt && (
              <div className='flex items-center gap-1.5'>
                <Clock className='h-3.5 w-3.5 opacity-50' />
                <span className="opacity-70">{t('roles.updated')} {formatDistanceToNow(new Date(role.updatedAt), { addSuffix: true })}</span>
              </div>
            )}
          </div>
          <Button variant='outline' onClick={() => onOpenChange(false)} className='min-w-[100px]'>
            {t('roles.close')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
