export const LLM_OPTIONS = [
  'gpt-4o-mini',
  'gpt-4o',
  'gpt-4.1',
  'gpt-4.1-mini',
  'gpt-4.1-nano',
  'gpt-5',
  'gpt-5-mini',
  'gpt-5-nano',
  'gpt-5.1',
  'gpt-5.2',
  'gpt-5.2-chat-latest',
  'gpt-5.4',
  'gpt-5.4-mini',
  'gpt-5.4-nano',
  'gpt-5.5',
  'claude-sonnet-4-5',
  'claude-sonnet-4',
  'claude-haiku-4-5',
  'claude-3-7-sonnet',
  'claude-3-5-sonnet',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3-pro-preview',
  'custom-llm'
];

export const REASONING_EFFORT_OPTIONS = ['none', 'low', 'medium', 'high'];

export const TTS_MODEL_OPTIONS = [
  'eleven_turbo_v2',
  'eleven_turbo_v2_5',
  'eleven_flash_v2',
  'eleven_flash_v2_5',
  'eleven_multilingual_v2',
  'eleven_v3_conversational'
];

export const ASR_QUALITY_OPTIONS = ['high'];
export const ASR_PROVIDER_OPTIONS = ['elevenlabs', 'scribe_realtime'];
export const AUDIO_FORMAT_OPTIONS = [
  'pcm_8000',
  'pcm_16000',
  'pcm_22050',
  'pcm_24000',
  'pcm_44100',
  'pcm_48000',
  'ulaw_8000'
];
export const TURN_EAGERNESS_OPTIONS = ['patient', 'normal', 'eager'];
export const SPELLING_PATIENCE_OPTIONS = ['auto', 'off'];
export const TURN_MODEL_OPTIONS = ['turn_v2', 'turn_v3'];
export const LANGUAGE_OPTIONS = [
  'en', 'hi', 'es', 'fr', 'de', 'pt', 'it', 'nl', 'pl', 'ja', 'zh', 'ko', 'ar', 'tr', 'id'
];

export const AGENT_FORM_FIELDS = [
  { key: 'name', path: ['name'], type: 'string', group: 'identity', label: 'Agent name' },
  { key: 'tags', path: ['tags'], type: 'list', group: 'identity', label: 'Tags', description: 'Comma-separated' },
  { key: 'first_message', path: ['conversation_config', 'agent', 'first_message'], type: 'string', group: 'agent', label: 'First message', description: 'Empty = wait for the user to speak first' },
  { key: 'language', path: ['conversation_config', 'agent', 'language'], type: 'string', group: 'agent', label: 'Language' },
  { key: 'hinglish_mode', path: ['conversation_config', 'agent', 'hinglish_mode'], type: 'boolean', group: 'agent', label: 'Hinglish mode' },
  { key: 'disable_first_message_interruptions', path: ['conversation_config', 'agent', 'disable_first_message_interruptions'], type: 'boolean', group: 'agent', label: 'Disable first-message interruptions' },
  { key: 'max_conversation_duration_message', path: ['conversation_config', 'agent', 'max_conversation_duration_message'], type: 'string', group: 'agent', label: 'Max duration message' },
  { key: 'prompt', path: ['conversation_config', 'agent', 'prompt', 'prompt'], type: 'string', group: 'llm', label: 'System prompt' },
  { key: 'llm', path: ['conversation_config', 'agent', 'prompt', 'llm'], type: 'string', group: 'llm', label: 'LLM' },
  { key: 'temperature', path: ['conversation_config', 'agent', 'prompt', 'temperature'], type: 'number', group: 'llm', label: 'Temperature' },
  { key: 'max_tokens', path: ['conversation_config', 'agent', 'prompt', 'max_tokens'], type: 'number', group: 'llm', label: 'Max tokens' },
  { key: 'timezone', path: ['conversation_config', 'agent', 'prompt', 'timezone'], type: 'string', group: 'llm', label: 'Prompt timezone' },
  { key: 'ignore_default_personality', path: ['conversation_config', 'agent', 'prompt', 'ignore_default_personality'], type: 'boolean', group: 'llm', label: 'Ignore default personality' },
  { key: 'reasoning_effort', path: ['conversation_config', 'agent', 'prompt', 'reasoning_effort'], type: 'string', group: 'llm', label: 'Reasoning effort' },
  { key: 'thinking_budget', path: ['conversation_config', 'agent', 'prompt', 'thinking_budget'], type: 'number', group: 'llm', label: 'Thinking budget' },
  { key: 'enable_reasoning_summary', path: ['conversation_config', 'agent', 'prompt', 'enable_reasoning_summary'], type: 'boolean', group: 'llm', label: 'Enable reasoning summary' },
  { key: 'tool_ids', path: ['conversation_config', 'agent', 'prompt', 'tool_ids'], type: 'list', group: 'llm', label: 'Tool IDs' },
  { key: 'mcp_server_ids', path: ['conversation_config', 'agent', 'prompt', 'mcp_server_ids'], type: 'list', group: 'llm', label: 'MCP server IDs' },
  { key: 'native_mcp_server_ids', path: ['conversation_config', 'agent', 'prompt', 'native_mcp_server_ids'], type: 'list', group: 'llm', label: 'Native MCP server IDs' },
  { key: 'cascade_timeout_seconds', path: ['conversation_config', 'agent', 'prompt', 'cascade_timeout_seconds'], type: 'number', group: 'llm', label: 'Backup LLM cascade timeout (s)' },
  { key: 'knowledge_base', path: ['conversation_config', 'agent', 'prompt', 'knowledge_base'], type: 'json', group: 'knowledge', label: 'Knowledge bases', description: 'JSON array: [{ "type": "file", "name": "...", "id": "...", "usage_mode": "auto" }]' },
  { key: 'rag', path: ['conversation_config', 'agent', 'prompt', 'rag'], type: 'json', group: 'knowledge', label: 'RAG config', description: 'JSON object for retrieval-augmented generation' },
  { key: 'backup_llm_config', path: ['conversation_config', 'agent', 'prompt', 'backup_llm_config'], type: 'json', group: 'knowledge', label: 'Backup LLM config' },
  { key: 'custom_llm', path: ['conversation_config', 'agent', 'prompt', 'custom_llm'], type: 'json', group: 'knowledge', label: 'Custom LLM', description: 'Required when LLM is custom-llm' },
  { key: 'built_in_tools', path: ['conversation_config', 'agent', 'prompt', 'built_in_tools'], type: 'json', group: 'knowledge', label: 'Built-in tools' },
  { key: 'voice_id', path: ['conversation_config', 'tts', 'voice_id'], type: 'string', group: 'tts', label: 'Voice ID' },
  { key: 'tts_model_id', path: ['conversation_config', 'tts', 'model_id'], type: 'string', group: 'tts', label: 'TTS model' },
  { key: 'stability', path: ['conversation_config', 'tts', 'stability'], type: 'number', group: 'tts', label: 'Stability (0-1)' },
  { key: 'speed', path: ['conversation_config', 'tts', 'speed'], type: 'number', group: 'tts', label: 'Speed' },
  { key: 'similarity_boost', path: ['conversation_config', 'tts', 'similarity_boost'], type: 'number', group: 'tts', label: 'Similarity boost (0-1)' },
  { key: 'agent_output_audio_format', path: ['conversation_config', 'tts', 'agent_output_audio_format'], type: 'string', group: 'tts', label: 'Agent output audio format', description: 'Twilio calls typically use ulaw_8000' },
  { key: 'expressive_mode', path: ['conversation_config', 'tts', 'expressive_mode'], type: 'boolean', group: 'tts', label: 'Expressive mode', description: 'v3 models only' },
  { key: 'suggested_audio_tags', path: ['conversation_config', 'tts', 'suggested_audio_tags'], type: 'json', group: 'tts', label: 'Suggested audio tags', description: 'JSON: [{ "tag": "calm", "description": "..." }]' },
  { key: 'pronunciation_dictionary_locators', path: ['conversation_config', 'tts', 'pronunciation_dictionary_locators'], type: 'json', group: 'tts', label: 'Pronunciation dictionaries', description: 'JSON: [{ "pronunciation_dictionary_id": "...", "version_id": "..." }]' },
  { key: 'asr_quality', path: ['conversation_config', 'asr', 'quality'], type: 'string', group: 'asr', label: 'ASR quality' },
  { key: 'asr_provider', path: ['conversation_config', 'asr', 'provider'], type: 'string', group: 'asr', label: 'ASR provider' },
  { key: 'user_input_audio_format', path: ['conversation_config', 'asr', 'user_input_audio_format'], type: 'string', group: 'asr', label: 'User audio format' },
  { key: 'keywords', path: ['conversation_config', 'asr', 'keywords'], type: 'list', group: 'asr', label: 'ASR keywords' },
  { key: 'turn_timeout', path: ['conversation_config', 'turn', 'turn_timeout'], type: 'number', group: 'turn', label: 'Turn timeout (s)' },
  { key: 'initial_wait_time', path: ['conversation_config', 'turn', 'initial_wait_time'], type: 'number', group: 'turn', label: 'Initial wait time (s)' },
  { key: 'silence_end_call_timeout', path: ['conversation_config', 'turn', 'silence_end_call_timeout'], type: 'number', group: 'turn', label: 'Silence end-call timeout (s)' },
  { key: 'turn_eagerness', path: ['conversation_config', 'turn', 'turn_eagerness'], type: 'string', group: 'turn', label: 'Turn eagerness' },
  { key: 'spelling_patience', path: ['conversation_config', 'turn', 'spelling_patience'], type: 'string', group: 'turn', label: 'Spelling patience' },
  { key: 'speculative_turn', path: ['conversation_config', 'turn', 'speculative_turn'], type: 'boolean', group: 'turn', label: 'Speculative turn' },
  { key: 'retranscribe_on_turn_timeout', path: ['conversation_config', 'turn', 'retranscribe_on_turn_timeout'], type: 'boolean', group: 'turn', label: 'Retranscribe on turn timeout' },
  { key: 'turn_model', path: ['conversation_config', 'turn', 'turn_model'], type: 'string', group: 'turn', label: 'Turn model' },
  { key: 'interruption_ignore_terms', path: ['conversation_config', 'turn', 'interruption_ignore_terms'], type: 'list', group: 'turn', label: 'Interruption ignore terms' },
  { key: 'interruption_ignore_term_languages', path: ['conversation_config', 'turn', 'interruption_ignore_term_languages'], type: 'list', group: 'turn', label: 'Ignore-term languages' },
  { key: 'merge_with_default_ignore_terms', path: ['conversation_config', 'turn', 'merge_with_default_ignore_terms'], type: 'boolean', group: 'turn', label: 'Merge default ignore terms' },
  { key: 'transcribe_on_disabled_interruptions', path: ['conversation_config', 'turn', 'transcribe_on_disabled_interruptions'], type: 'boolean', group: 'turn', label: 'Transcribe while interruptions disabled' },
  { key: 'soft_timeout_seconds', path: ['conversation_config', 'turn', 'soft_timeout_config', 'timeout_seconds'], type: 'number', group: 'turn', label: 'Soft timeout (s)', description: '-1 disables' },
  { key: 'soft_timeout_message', path: ['conversation_config', 'turn', 'soft_timeout_config', 'message'], type: 'string', group: 'turn', label: 'Soft timeout message' },
  { key: 'additional_soft_timeout_messages', path: ['conversation_config', 'turn', 'soft_timeout_config', 'additional_soft_timeout_messages'], type: 'json', group: 'turn', label: 'Additional soft timeout messages' },
  { key: 'use_llm_generated_soft_timeout', path: ['conversation_config', 'turn', 'soft_timeout_config', 'use_llm_generated_message'], type: 'boolean', group: 'turn', label: 'LLM-generated soft timeout message' },
  { key: 'randomize_fillers', path: ['conversation_config', 'turn', 'soft_timeout_config', 'randomize_fillers'], type: 'boolean', group: 'turn', label: 'Randomize filler order' },
  { key: 'max_soft_timeouts_per_generation', path: ['conversation_config', 'turn', 'soft_timeout_config', 'max_soft_timeouts_per_generation'], type: 'number', group: 'turn', label: 'Max fillers per LLM response' },
  { key: 'disable_soft_timeout_until_first_user_message', path: ['conversation_config', 'turn', 'soft_timeout_config', 'disable_until_first_user_message'], type: 'boolean', group: 'turn', label: 'No fillers before first user message' },
  { key: 'background_voice_detection', path: ['conversation_config', 'vad', 'background_voice_detection'], type: 'boolean', group: 'vad', label: 'Background voice detection' },
  { key: 'text_only', path: ['conversation_config', 'conversation', 'text_only'], type: 'boolean', group: 'conversation', label: 'Text only' },
  { key: 'max_duration_seconds', path: ['conversation_config', 'conversation', 'max_duration_seconds'], type: 'number', group: 'conversation', label: 'Max duration (s)' },
  { key: 'record_voice', path: ['platform_settings', 'privacy', 'record_voice'], type: 'boolean', group: 'platform', label: 'Record voice' },
  { key: 'zero_retention_mode', path: ['platform_settings', 'privacy', 'zero_retention_mode'], type: 'boolean', group: 'platform', label: 'Zero retention mode' },
  { key: 'retention_days', path: ['platform_settings', 'privacy', 'retention_days'], type: 'number', group: 'platform', label: 'Retention days', description: '-1 = no limit' },
  { key: 'agent_concurrency_limit', path: ['platform_settings', 'call_limits', 'agent_concurrency_limit'], type: 'number', group: 'platform', label: 'Agent concurrency limit', description: '-1 = unlimited' },
  { key: 'daily_limit', path: ['platform_settings', 'call_limits', 'daily_limit'], type: 'number', group: 'platform', label: 'Daily conversation limit' },
  { key: 'bursting_enabled', path: ['platform_settings', 'call_limits', 'bursting_enabled'], type: 'boolean', group: 'platform', label: 'Bursting enabled' },
  { key: 'override_first_message', path: ['platform_settings', 'overrides', 'conversation_config_override', 'agent', 'first_message'], type: 'boolean', group: 'platform', label: 'Allow first-message override', description: 'Required so screening calls can inject a custom greeting' },
  { key: 'override_prompt', path: ['platform_settings', 'overrides', 'conversation_config_override', 'agent', 'prompt', 'prompt'], type: 'boolean', group: 'platform', label: 'Allow prompt override' },
  { key: 'override_language', path: ['platform_settings', 'overrides', 'conversation_config_override', 'agent', 'language'], type: 'boolean', group: 'platform', label: 'Allow language override' },
  { key: 'override_voice_id', path: ['platform_settings', 'overrides', 'conversation_config_override', 'tts', 'voice_id'], type: 'boolean', group: 'platform', label: 'Allow voice override' },
  { key: 'override_knowledge_base', path: ['platform_settings', 'overrides', 'conversation_config_override', 'agent', 'prompt', 'knowledge_base'], type: 'boolean', group: 'platform', label: 'Allow knowledge-base override' }
];

export const HIGH_PERFORMANCE_AGENT = {
  name: 'New screening agent',
  tags: ['hireflow', 'screening'],
  conversation_config: {
    agent: {
      language: 'en',
      disable_first_message_interruptions: true,
      first_message: 'Hi {{candidate}}, this is a screening call. Is now a good time?',
      prompt: {
        prompt: 'You are a concise screening interviewer. Ask one question at a time. Keep replies to 1-2 sentences. Confirm facts, then move on.',
        llm: 'gpt-4o-mini',
        temperature: 0.3,
        enable_reasoning_summary: false,
        timezone: 'UTC',
        // Without this system tool the agent can say goodbye but has no way to hang up.
        built_in_tools: {
          end_call: {
            type: 'system',
            name: 'end_call',
            description: 'End the call once the closing line has been said, or when the candidate is not interested or asks to reschedule.',
            params: { system_tool_type: 'end_call' }
          }
        }
      }
    },
    tts: {
      model_id: 'eleven_flash_v2_5',
      stability: 0.5,
      speed: 1,
      similarity_boost: 0.8,
      agent_output_audio_format: 'ulaw_8000'
    },
    asr: {
      quality: 'high',
      provider: 'scribe_realtime',
      user_input_audio_format: 'ulaw_8000'
    },
    turn: {
      turn_timeout: 7,
      turn_eagerness: 'normal',
      spelling_patience: 'auto',
      speculative_turn: true,
      turn_model: 'turn_v3',
      merge_with_default_ignore_terms: true
    },
    vad: { background_voice_detection: false },
    conversation: { max_duration_seconds: 600, text_only: false }
  },
  platform_settings: {
    overrides: {
      conversation_config_override: {
        agent: {
          first_message: true,
          language: true,
          prompt: { prompt: true, knowledge_base: true }
        },
        tts: { voice_id: true }
      }
    },
    privacy: { record_voice: true, retention_days: -1, zero_retention_mode: false },
    call_limits: { agent_concurrency_limit: -1, bursting_enabled: true }
  }
};

export const FORM_GROUPS = [
  { id: 'identity', label: 'Identity' },
  { id: 'agent', label: 'Agent' },
  { id: 'llm', label: 'Prompt & LLM' },
  { id: 'knowledge', label: 'Knowledge & tools' },
  { id: 'tts', label: 'Voice (TTS)' },
  { id: 'asr', label: 'Speech recognition' },
  { id: 'turn', label: 'Turn taking' },
  { id: 'vad', label: 'VAD' },
  { id: 'conversation', label: 'Conversation' },
  { id: 'platform', label: 'Platform' },
  { id: 'advanced', label: 'Advanced JSON' }
];

export function getFormOptions() {
  return {
    groups: FORM_GROUPS,
    fields: AGENT_FORM_FIELDS,
    llm: LLM_OPTIONS,
    ttsModels: TTS_MODEL_OPTIONS,
    asrQuality: ASR_QUALITY_OPTIONS,
    asrProvider: ASR_PROVIDER_OPTIONS,
    audioFormats: AUDIO_FORMAT_OPTIONS,
    turnEagerness: TURN_EAGERNESS_OPTIONS,
    spellingPatience: SPELLING_PATIENCE_OPTIONS,
    turnModels: TURN_MODEL_OPTIONS,
    languages: LANGUAGE_OPTIONS,
    reasoningEffort: REASONING_EFFORT_OPTIONS,
    defaults: flattenAgentForForm(HIGH_PERFORMANCE_AGENT)
  };
}

export function getByPath(obj, path) {
  return path.reduce((acc, key) => (acc == null ? acc : acc[key]), obj);
}

export function setByPath(obj, path, value) {
  let cursor = obj;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    if (cursor[key] == null || typeof cursor[key] !== 'object' || Array.isArray(cursor[key])) {
      cursor[key] = {};
    }
    cursor = cursor[key];
  }
  cursor[path[path.length - 1]] = value;
}

function toList(value) {
  if (Array.isArray(value)) return value.join(', ');
  if (value == null) return '';
  return String(value);
}

function parseList(value) {
  if (Array.isArray(value)) return value;
  if (value == null || value === '') return [];
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseNumber(value) {
  if (value === '' || value == null) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function flattenAgentForForm(agent) {
  const form = {};
  for (const field of AGENT_FORM_FIELDS) {
    const raw = getByPath(agent, field.path);
    if (field.type === 'list') form[field.key] = toList(raw);
    else if (field.type === 'boolean') form[field.key] = Boolean(raw);
    else if (field.type === 'json') {
      form[field.key] = raw == null || raw === ''
        ? ''
        : typeof raw === 'string' ? raw : JSON.stringify(raw, null, 2);
    } else if (raw == null) form[field.key] = '';
    else form[field.key] = raw;
  }
  form.platform_settings = JSON.stringify(agent.platform_settings ?? {}, null, 2);
  form.workflow = JSON.stringify(agent.workflow ?? {}, null, 2);
  return form;
}

export function applyFormToAgent(existing, form) {
  const next = structuredClone(existing ?? {});
  if (form.platform_settings != null && form.platform_settings !== '') {
    next.platform_settings =
      typeof form.platform_settings === 'string'
        ? JSON.parse(form.platform_settings)
        : form.platform_settings;
  }
  if (form.workflow != null && form.workflow !== '') {
    next.workflow =
      typeof form.workflow === 'string' ? JSON.parse(form.workflow) : form.workflow;
  }

  for (const field of AGENT_FORM_FIELDS) {
    if (!(field.key in form)) continue;
    const raw = form[field.key];
    let value;
    if (field.type === 'list') value = parseList(raw);
    else if (field.type === 'number') {
      value = parseNumber(raw);
      if (value === undefined) continue;
    } else if (field.type === 'boolean') value = Boolean(raw);
    else if (field.type === 'json') {
      if (raw == null || raw === '') continue;
      value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } else if (raw == null || raw === '') continue;
    else value = raw;
    setByPath(next, field.path, value);
  }

  return {
    name: next.name,
    tags: next.tags,
    conversation_config: next.conversation_config,
    platform_settings: next.platform_settings,
    ...(next.workflow && Object.keys(next.workflow).length ? { workflow: next.workflow } : {})
  };
}
