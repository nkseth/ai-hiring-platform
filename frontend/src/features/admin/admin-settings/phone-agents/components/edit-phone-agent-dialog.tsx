'use client';

import { PhoneAgentDialog } from './create-phone-agent-dialog';

interface EditPhoneAgentDialogProps {
  phoneAgent: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditPhoneAgentDialog({
  phoneAgent,
  open,
  onOpenChange
}: EditPhoneAgentDialogProps) {
  return (
    <PhoneAgentDialog
      phoneAgent={phoneAgent}
      open={open}
      onOpenChange={onOpenChange}
      mode="edit"
    />
  );
}