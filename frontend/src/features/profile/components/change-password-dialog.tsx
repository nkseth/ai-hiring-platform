'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Lock, Eye, EyeOff } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { changePassword } from '@/lib/actions/user';

const createFormSchema = (t: (key: string) => string) => z
  .object({
    oldPassword: z.string().min(1, {
      message: t('profile.changePassword.validation.currentPasswordRequired')
    }),
    newPassword: z
      .string()
      .min(8, {
        message: t('profile.changePassword.validation.newPasswordMinLength')
      })
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        message: t('profile.changePassword.validation.passwordComplexity')
      }),
    confirmPassword: z.string()
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: t('profile.changePassword.validation.passwordsMismatch'),
    path: ['confirmPassword']
  })
  .refine((data) => data.oldPassword !== data.newPassword, {
    message: t('profile.changePassword.validation.passwordsMustBeDifferent'),
    path: ['newPassword']
  });

export function ChangePasswordDialog() {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
    confirm: false
  });
  const router = useRouter();
  const { t } = useTranslation();

  const FormSchema = createFormSchema(t);
  
  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      oldPassword: '',
      newPassword: '',
      confirmPassword: ''
    }
  });

  const togglePasswordVisibility = (field: 'old' | 'new' | 'confirm') => {
    setShowPasswords((prev) => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    setIsLoading(true);
    try {
      await changePassword({
        oldPassword: data.oldPassword,
        newPassword: data.newPassword
      });
      toast.success(t('profile.changePassword.messages.success'));
      setOpen(false);
      form.reset();
      router.refresh();
    } catch (error: any) {
      // eslint-disable-next-line no-console
      console.error('Error:', error);
      toast.error(error.message || t('profile.changePassword.messages.error'));
    } finally {
      setIsLoading(false);
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset();
      setShowPasswords({ old: false, new: false, confirm: false });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className='bg-primary gap-2'>
          <Lock className='h-4 w-4' />
          {t('profile.changePassword.button')}
        </Button>
      </DialogTrigger>
      <DialogContent className=''>
        <DialogHeader className='space-y-3'>
          <DialogTitle className='flex items-center gap-2'>
            <Lock className='h-5 w-5' />
            {t('profile.changePassword.title')}
          </DialogTitle>
          <DialogDescription>
            {t('profile.changePassword.description')}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
            <div className='space-y-4'>
              <FormField
                control={form.control}
                name='oldPassword'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('profile.changePassword.fields.currentPassword')}</FormLabel>
                    <FormControl>
                      <div className='relative'>
                        <Input
                          type={showPasswords.old ? 'text' : 'password'}
                          placeholder={t('profile.changePassword.placeholders.currentPassword')}
                          {...field}
                        />
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          className='absolute top-0 right-0 h-full px-3 py-2 hover:bg-transparent'
                          onClick={() => togglePasswordVisibility('old')}
                        >
                          {showPasswords.old ? (
                            <EyeOff className='h-4 w-4' />
                          ) : (
                            <Eye className='h-4 w-4' />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='newPassword'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('profile.changePassword.fields.newPassword')}</FormLabel>
                    <FormControl>
                      <div className='relative'>
                        <Input
                          type={showPasswords.new ? 'text' : 'password'}
                          placeholder={t('profile.changePassword.placeholders.newPassword')}
                          {...field}
                        />
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          className='absolute top-0 right-0 h-full px-3 py-2 hover:bg-transparent'
                          onClick={() => togglePasswordVisibility('new')}
                        >
                          {showPasswords.new ? (
                            <EyeOff className='h-4 w-4' />
                          ) : (
                            <Eye className='h-4 w-4' />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormDescription>
                      {t('profile.changePassword.requirements')}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='confirmPassword'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('profile.changePassword.fields.confirmPassword')}</FormLabel>
                    <FormControl>
                      <div className='relative'>
                        <Input
                          type={showPasswords.confirm ? 'text' : 'password'}
                          placeholder={t('profile.changePassword.placeholders.confirmPassword')}
                          {...field}
                        />
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          className='absolute top-0 right-0 h-full px-3 py-2 hover:bg-transparent'
                          onClick={() => togglePasswordVisibility('confirm')}
                        >
                          {showPasswords.confirm ? (
                            <EyeOff className='h-4 w-4' />
                          ) : (
                            <Eye className='h-4 w-4' />
                          )}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className='gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setOpen(false)}
                disabled={isLoading}
              >
                {t('profile.changePassword.actions.cancel')}
              </Button>
              <Button type='submit' disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    {t('profile.changePassword.actions.changing')}
                  </>
                ) : (
                  t('profile.changePassword.actions.change')
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
