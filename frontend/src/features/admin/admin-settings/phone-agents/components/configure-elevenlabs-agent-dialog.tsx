'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogLargeContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  getElevenLabsAgent,
  getElevenLabsAgentOptions,
  getElevenLabsVoices,
  saveElevenLabsAgent,
  createElevenLabsAgent
} from '@/lib/actions/admin/elevenlabs-agents';

type Field = {
  key: string;
  type: 'string' | 'number' | 'boolean' | 'list' | 'json';
  group: string;
  label: string;
  description?: string;
};

type Options = {
  groups: { id: string; label: string }[];
  fields: Field[];
  llm: string[];
  ttsModels: string[];
  asrQuality: string[];
  asrProvider: string[];
  audioFormats: string[];
  turnEagerness: string[];
  spellingPatience: string[];
  turnModels: string[];
  languages: string[];
  reasoningEffort?: string[];
  defaults?: Record<string, any>;
};

const SELECT_OPTIONS: Record<string, keyof Options> = {
  language: 'languages',
  llm: 'llm',
  tts_model_id: 'ttsModels',
  asr_quality: 'asrQuality',
  asr_provider: 'asrProvider',
  user_input_audio_format: 'audioFormats',
  agent_output_audio_format: 'audioFormats',
  turn_eagerness: 'turnEagerness',
  spelling_patience: 'spellingPatience',
  turn_model: 'turnModels',
  reasoning_effort: 'reasoningEffort'
};

const TEXTAREA_KEYS = new Set([
  'prompt',
  'first_message',
  'max_conversation_duration_message',
  'soft_timeout_message'
]);

export function ConfigureElevenLabsAgentDialog({
  agentId,
  mappingId,
  mode = 'edit',
  open,
  onOpenChange
}: {
  agentId?: string;
  mappingId?: number;
  mode?: 'create' | 'edit';
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, any>>({});
  const [options, setOptions] = useState<Options | null>(null);
  const [voices, setVoices] = useState<{ voiceId: string; name: string }[]>([]);
  const [createdAgentId, setCreatedAgentId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && !agentId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setCreatedAgentId(null);
      try {
        if (mode === 'create') {
          const [opts, voiceList] = await Promise.all([
            getElevenLabsAgentOptions(),
            getElevenLabsVoices()
          ]);
          if (cancelled) return;
          if (!opts) {
            toast.error('Could not load agent form options');
            return;
          }
          setOptions(opts);
          setForm(opts.defaults || {});
          setVoices(Array.isArray(voiceList) ? voiceList : []);
          return;
        }

        const [agent, voiceList] = await Promise.all([
          getElevenLabsAgent(agentId as string, mappingId),
          getElevenLabsVoices()
        ]);
        if (cancelled) return;
        if (!agent) {
          toast.error('Could not load agent');
          return;
        }
        setForm(agent.form || {});
        setOptions(agent.options || null);
        setVoices(Array.isArray(voiceList) ? voiceList : []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, agentId, mappingId, mode]);

  const setField = (key: string, value: unknown) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onSave = async () => {
    setSaving(true);
    try {
      if (mode === 'create') {
        const result = await createElevenLabsAgent(form, mappingId);
        if (result?.agentId) {
          setCreatedAgentId(result.agentId);
          toast.success(`Created agent ${result.agentId}. Paste this ID into a phone mapping.`);
        }
        return;
      }
      const result = await saveElevenLabsAgent(agentId as string, form, mappingId);
      if (result) onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const renderField = (field: Field) => {
    const value = form[field.key];
    if (field.type === 'boolean') {
      return (
        <div key={field.key} className='flex items-center justify-between rounded-lg border p-3'>
          <div>
            <Label>{field.label}</Label>
            {field.description ? (
              <p className='text-muted-foreground text-xs'>{field.description}</p>
            ) : null}
          </div>
          <Switch checked={Boolean(value)} onCheckedChange={(checked) => setField(field.key, checked)} />
        </div>
      );
    }

    if (field.type === 'json' || TEXTAREA_KEYS.has(field.key)) {
      return (
        <div key={field.key} className='space-y-1.5'>
          <Label>{field.label}</Label>
          <Textarea
            className={field.type === 'json' ? 'font-mono text-xs' : undefined}
            rows={field.key === 'prompt' ? 10 : field.type === 'json' ? 8 : 3}
            value={value ?? ''}
            onChange={(e) => setField(field.key, e.target.value)}
          />
          {field.description ? (
            <p className='text-muted-foreground text-xs'>{field.description}</p>
          ) : null}
        </div>
      );
    }

    if (field.key === 'voice_id') {
      const known = voices.some((voice) => voice.voiceId === value);
      return (
        <div key={field.key} className='space-y-1.5'>
          <Label>{field.label}</Label>
          {voices.length === 0 ? (
            <Input value={value ?? ''} onChange={(e) => setField(field.key, e.target.value)} />
          ) : (
            <Select value={value || undefined} onValueChange={(v) => setField(field.key, v)}>
              <SelectTrigger className='w-full'>
                <SelectValue placeholder='Select voice' />
              </SelectTrigger>
              <SelectContent>
                {!known && value ? <SelectItem value={value}>{value}</SelectItem> : null}
                {voices.map((voice) => (
                  <SelectItem key={voice.voiceId} value={voice.voiceId}>
                    {voice.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      );
    }

    const optionKey = SELECT_OPTIONS[field.key];
    if (optionKey && options) {
      const items = (options[optionKey] as string[]) || [];
      return (
        <div key={field.key} className='space-y-1.5'>
          <Label>{field.label}</Label>
          <Select value={value || undefined} onValueChange={(v) => setField(field.key, v)}>
            <SelectTrigger className='w-full'>
              <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {items.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );
    }

    return (
      <div key={field.key} className='space-y-1.5'>
        <Label>{field.label}</Label>
        <Input
          type={field.type === 'number' ? 'number' : 'text'}
          value={value ?? ''}
          onChange={(e) => setField(field.key, e.target.value)}
        />
        {field.description ? (
          <p className='text-muted-foreground text-xs'>{field.description}</p>
        ) : null}
      </div>
    );
  };

  const groups = (options?.groups || []).filter((group) => group.id !== 'advanced');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogLargeContent className='max-h-[90vh]'>
        <DialogHeader className='px-6 pt-6'>
          <DialogTitle>
            {mode === 'create' ? 'Create screening agent' : 'Configure phone agent'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Saved in HireFlow, then created on ElevenLabs for live calls. Twilio setup stays in ElevenLabs.'
              : 'Settings load from HireFlow. Save updates your database first, then pushes to ElevenLabs for live calls.'}
          </DialogDescription>
        </DialogHeader>

        {createdAgentId ? (
          <div className='space-y-2 px-6'>
            <p className='text-sm'>Agent created. Copy this ID into a phone mapping:</p>
            <Input readOnly value={createdAgentId} />
          </div>
        ) : null}

        {loading || !options ? (
          <div className='flex flex-1 items-center justify-center py-16'>
            <Loader2 className='h-6 w-6 animate-spin' />
          </div>
        ) : (
          <Tabs defaultValue='identity' className='flex min-h-0 flex-1 flex-col px-6'>
            <TabsList className='flex h-auto w-full flex-wrap'>
              {groups.map((group) => (
                <TabsTrigger key={group.id} value={group.id}>
                  {group.label}
                </TabsTrigger>
              ))}
              <TabsTrigger value='advanced'>Advanced JSON</TabsTrigger>
            </TabsList>
            <div className='min-h-0 flex-1 overflow-y-auto py-4'>
              {groups.map((group) => (
                <TabsContent key={group.id} value={group.id} className='space-y-4'>
                  {(options.fields || [])
                    .filter((field) => field.group === group.id)
                    .map(renderField)}
                </TabsContent>
              ))}
              <TabsContent value='advanced' className='space-y-4'>
                <div className='space-y-1.5'>
                  <Label>Platform settings</Label>
                  <Textarea
                    rows={12}
                    value={form.platform_settings ?? ''}
                    onChange={(e) => setField('platform_settings', e.target.value)}
                  />
                </div>
                <div className='space-y-1.5'>
                  <Label>Workflow</Label>
                  <Textarea
                    rows={10}
                    value={form.workflow ?? ''}
                    onChange={(e) => setField('workflow', e.target.value)}
                  />
                </div>
              </TabsContent>
            </div>
          </Tabs>
        )}

        <DialogFooter className='px-6 pb-6'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type='button' onClick={onSave} disabled={saving || loading}>
            {saving && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
            {mode === 'create' ? 'Create agent' : 'Save agent'}
          </Button>
        </DialogFooter>
      </DialogLargeContent>
    </Dialog>
  );
}
