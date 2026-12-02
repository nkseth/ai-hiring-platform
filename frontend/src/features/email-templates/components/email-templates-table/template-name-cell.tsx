
'use client';

import { useState } from 'react';
import type { EmailTemplate } from './columns';
import { EmailTemplatePreviewDialog } from '../email-template-preview-dialog';
import { Mail } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface TemplateNameCellProps {
    template: EmailTemplate;
}

export function TemplateNameCell({ template }: TemplateNameCellProps) {
    const [showPreview, setShowPreview] = useState(false);

    return (
        <>
            <div
                className='flex items-center cursor-pointer group gap-2'
                onClick={() => setShowPreview(true)}
            >
                <Mail className='text-muted-foreground h-4 w-4 shrink-0' />
                <span className='font-medium hover:underline hover:underline-offset-4 hover:decoration-primary/50'>
                    {template.name || 'Untitled Template'}
                </span>
            </div>

            <EmailTemplatePreviewDialog
                open={showPreview}
                onOpenChange={setShowPreview}
                template={template}
            />
        </>
    );
}
