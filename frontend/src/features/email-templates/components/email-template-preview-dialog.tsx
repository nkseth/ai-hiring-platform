'use client';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { EmailTemplate } from './email-templates-table/columns';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatDistanceToNow } from 'date-fns';
import { EMAIL_TEMPLATE_CATEGORY_LABELS, EMAIL_TYPE_LABELS, type EmailCategory } from '../constants';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

interface EmailTemplatePreviewDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    template: EmailTemplate | null;
}

export function EmailTemplatePreviewDialog({
    open,
    onOpenChange,
    template
}: EmailTemplatePreviewDialogProps) {
    const { t } = useTranslation();
    if (!template) return null;

    const categoryLabel = template.category
        ? EMAIL_TEMPLATE_CATEGORY_LABELS[template.category as EmailCategory] ?? template.category
        : '';
    const emailTypeLabel = template.emailType
        ? EMAIL_TYPE_LABELS[template.emailType] ?? template.emailType
        : '';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[56vw] bg-background'>
                <DialogHeader className='flex-shrink-0 pb-4'>
                    <div className='flex items-start justify-between pr-8'>
                        <div>
                            <DialogTitle className='text-xl font-semibold'>
                                {t('emailTemplates.preview.title')}: {template.name}
                            </DialogTitle>
                            <p className='mt-1 text-sm text-muted-foreground'>
                                {t('emailTemplates.preview.description')}
                            </p>
                        </div>
                        <div className='flex items-center gap-2 text-xs'>
                            {categoryLabel && (
                                <Badge variant='outline'>{categoryLabel}</Badge>
                            )}
                            {emailTypeLabel && (
                                <Badge variant='secondary'>{emailTypeLabel}</Badge>
                            )}
                        </div>
                    </div>
                </DialogHeader>

                <Separator />

                {/* Email Client Mockup container */}
                <div className='flex-1 overflow-hidden flex flex-col bg-muted/20 rounded-lg border mt-4'>
                    {/* Mock header */}
                    <div className='bg-muted/50 border-b px-6 py-4 space-y-3 flex-shrink-0'>
                        <div className='flex items-center gap-4 text-sm'>
                            <span className='w-16 font-semibold text-muted-foreground text-right'>{t('emailTemplates.preview.from')}</span>
                            <span className='font-medium'>Your Company &lt;hello@yourcompany.com&gt;</span>
                        </div>
                        <div className='flex items-center gap-4 text-sm'>
                            <span className='w-16 font-semibold text-muted-foreground text-right'>{t('emailTemplates.preview.to')}</span>
                            <span className='text-muted-foreground'>{"{{Recipient Email}}"}</span>
                        </div>
                        <div className='flex items-center gap-4 text-sm'>
                            <span className='w-16 font-semibold text-muted-foreground text-right'>{t('emailTemplates.preview.subject')}</span>
                            <span className='font-semibold text-foreground'>{template.subject}</span>
                        </div>
                    </div>

                    {/* Email body (white background to simulate email) */}
                    <div className='flex-1 min-h-0 bg-white dark:bg-zinc-950 overflow-hidden relative'>
                        <ScrollArea className='h-full w-full'>
                            <div className='p-8 max-w-3xl mx-auto'>
                                <div
                                    className='prose prose-sm dark:prose-invert max-w-none text-black dark:text-white leading-relaxed break-words'
                                    dangerouslySetInnerHTML={{ __html: template.htmlContent }}
                                />
                            </div>
                        </ScrollArea>
                    </div>
                </div>

                <Separator className="mt-4" />

                <div className='flex shrink-0 items-center justify-between pt-4'>
                    <div className='text-xs text-muted-foreground'>
                        {t('emailTemplates.preview.lastUpdated')} {formatDistanceToNow(new Date(template.updatedAt), { addSuffix: true })}
                    </div>
                    {template.allowedVars && template.allowedVars.length > 0 && (
                        <div className='flex items-center gap-2'>
                            <span className='text-xs font-medium text-muted-foreground'>{t('emailTemplates.preview.variablesUsed')}</span>
                            <div className='flex flex-wrap gap-1.5'>
                                {template.allowedVars.map((variable) => (
                                    <Badge key={variable} variant='outline' className='font-mono text-[10px] px-1.5 py-0'>
                                        {variable}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
