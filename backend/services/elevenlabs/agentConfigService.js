import { getLogger } from '../logging/logger.js';
import { flattenAgentForForm, applyFormToAgent, getFormOptions, HIGH_PERFORMANCE_AGENT } from './agentConfigFields.js';
import { SCREENING_AGENT_PRESETS } from './screeningAgentPresets.js';

const logger = getLogger('elevenlabs', 'agentConfig');
const API_BASE = 'https://api.elevenlabs.io';

function apiKey() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    const err = new Error('ELEVENLABS_API_KEY is not configured');
    err.statusCode = 500;
    throw err;
  }
  return key;
}

async function elevenLabsRequest(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'xi-api-key': apiKey(),
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!response.ok) {
    const message =
      data?.detail?.message ||
      data?.detail ||
      data?.message ||
      `ElevenLabs request failed (${response.status})`;
    const err = new Error(typeof message === 'string' ? message : JSON.stringify(message));
    err.statusCode = response.status === 404 ? 404 : 502;
    err.details = data;
    throw err;
  }

  return data;
}

function mappingStateSelect() {
  return {
    id: true,
    agentId: true,
    firstMessage: true,
    agentConfig: true,
    agentSnapshot: true
  };
}

function hasStoredForm(mapping) {
  return Boolean(
    mapping?.agentConfig &&
    typeof mapping.agentConfig === 'object' &&
    !Array.isArray(mapping.agentConfig) &&
    Object.keys(mapping.agentConfig).length > 0
  );
}

async function loadMapping(prisma, { mappingId, agentId } = {}) {
  if (!prisma) return null;
  if (mappingId) {
    return prisma.agentPhoneMapping.findUnique({
      where: { id: Number(mappingId) },
      select: mappingStateSelect()
    });
  }
  if (!agentId) return null;
  return prisma.agentPhoneMapping.findFirst({
    where: { agentId },
    orderBy: [{ priority: 'asc' }, { id: 'asc' }],
    select: mappingStateSelect()
  });
}

async function saveMappingAgentState(prisma, mappingId, { form, snapshot, agentId, firstMessage } = {}) {
  if (!prisma || mappingId == null) return;
  await prisma.agentPhoneMapping.update({
    where: { id: Number(mappingId) },
    data: {
      ...(agentId ? { agentId } : {}),
      ...(firstMessage !== undefined ? { firstMessage } : {}),
      ...(form ? { agentConfig: form } : {}),
      ...(snapshot ? { agentSnapshot: snapshot } : {})
    }
  });
}

function formToPayload(base, form) {
  try {
    return applyFormToAgent(structuredClone(base || HIGH_PERFORMANCE_AGENT), form);
  } catch (err) {
    if (err instanceof SyntaxError) {
      const parseErr = new Error('Advanced JSON is invalid');
      parseErr.statusCode = 400;
      throw parseErr;
    }
    throw err;
  }
}

function mappingConnection(mapping) {
  if (!mapping) {
    return {
      mappingId: null,
      countryCode: null,
      country: null,
      timezone: null,
      phoneNumber: null,
      phoneNoId: null,
      isActive: null,
      connected: false
    };
  }
  return {
    mappingId: mapping.id,
    countryCode: mapping.countryCode,
    country: mapping.country,
    timezone: mapping.timezone,
    phoneNumber: mapping.phoneNumber,
    phoneNoId: mapping.phoneNoId,
    isActive: mapping.isActive,
    connected: true
  };
}

export async function listAgents({ prisma } = {}) {
  const data = await elevenLabsRequest('/v1/convai/agents');
  const remote = (data.agents || []).map((agent) => ({
    agentId: agent.agent_id,
    name: agent.name,
    tags: agent.tags || []
  }));

  if (!prisma) {
    return remote.map((agent) => ({ ...agent, ...mappingConnection(null), source: 'elevenlabs' }));
  }

  const mappings = await prisma.agentPhoneMapping.findMany({
    orderBy: [{ priority: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      agentId: true,
      countryCode: true,
      country: true,
      timezone: true,
      phoneNumber: true,
      phoneNoId: true,
      isActive: true,
      agentConfig: true
    }
  });
  const byAgentId = new Map(mappings.map((mapping) => [mapping.agentId, mapping]));

  const listed = remote.map((agent) => {
    const mapping = byAgentId.get(agent.agentId);
    return {
      ...agent,
      name: mapping?.agentConfig?.name || agent.name,
      ...mappingConnection(mapping),
      source: 'elevenlabs'
    };
  });

  for (const mapping of mappings) {
    if (byAgentId.has(mapping.agentId) && remote.some((agent) => agent.agentId === mapping.agentId)) {
      continue;
    }
    if (listed.some((agent) => agent.agentId === mapping.agentId)) continue;
    listed.push({
      agentId: mapping.agentId,
      name: mapping.agentConfig?.name || mapping.agentId,
      tags: [],
      ...mappingConnection(mapping),
      source: 'db'
    });
  }

  return listed;
}

export async function listVoices() {
  const data = await elevenLabsRequest('/v1/voices');
  return (data.voices || []).map((voice) => ({
    voiceId: voice.voice_id,
    name: voice.name,
    category: voice.category
  }));
}

export async function getAgent(agentId, { prisma, mappingId } = {}) {
  const mapping = await loadMapping(prisma, { mappingId, agentId });
  if (hasStoredForm(mapping)) {
    return {
      agentId: mapping.agentId || agentId,
      mappingId: mapping.id,
      form: mapping.agentConfig,
      options: getFormOptions(),
      source: 'db'
    };
  }

  const agent = await elevenLabsRequest(`/v1/convai/agents/${encodeURIComponent(agentId)}`);
  const form = flattenAgentForForm(agent);
  if (mapping?.id && prisma) {
    await saveMappingAgentState(prisma, mapping.id, {
      form,
      snapshot: agent,
      agentId: agent.agent_id || agentId,
      firstMessage: form.first_message || mapping.firstMessage
    });
  }

  return {
    agentId: agent.agent_id || agentId,
    mappingId: mapping?.id ?? null,
    raw: agent,
    form,
    options: getFormOptions(),
    source: mapping ? 'hydrated' : 'elevenlabs'
  };
}

export async function updateAgent(agentId, form, { mappingId, prisma } = {}) {
  const mapping = await loadMapping(prisma, { mappingId, agentId });
  const payload = formToPayload(mapping?.agentSnapshot || HIGH_PERFORMANCE_AGENT, form);

  if (mapping?.id && prisma) {
    await saveMappingAgentState(prisma, mapping.id, {
      form,
      snapshot: payload,
      agentId,
      firstMessage: form.first_message ?? mapping.firstMessage
    });
  }

  logger.info({ agentId, mappingId: mapping?.id ?? mappingId ?? null }, 'Pushing stored agent config to ElevenLabs');
  const updated = await elevenLabsRequest(`/v1/convai/agents/${encodeURIComponent(agentId)}`, {
    method: 'PATCH',
    body: payload
  });

  return {
    agentId: updated.agent_id || agentId,
    mappingId: mapping?.id ?? null,
    raw: updated,
    form,
    source: 'db'
  };
}

async function createAgentFromPayload(payload) {
  if (!payload?.name) {
    const err = new Error('Agent name is required');
    err.statusCode = 400;
    throw err;
  }
  if (!payload.conversation_config) {
    const err = new Error('conversation_config is required');
    err.statusCode = 400;
    throw err;
  }

  logger.info({ name: payload.name }, 'Creating ElevenLabs agent');
  const created = await elevenLabsRequest('/v1/convai/agents/create', {
    method: 'POST',
    body: payload
  });
  const createdId = created.agent_id || created.agentId;
  const agent = created.conversation_config
    ? created
    : await elevenLabsRequest(`/v1/convai/agents/${encodeURIComponent(createdId)}`);

  return {
    agentId: agent.agent_id || createdId,
    name: agent.name || payload.name,
    raw: agent,
    form: flattenAgentForForm(agent)
  };
}

export async function createAgent(form, { prisma, mappingId } = {}) {
  const payload = formToPayload(HIGH_PERFORMANCE_AGENT, form);
  const created = await createAgentFromPayload(payload);

  if (mappingId && prisma) {
    await saveMappingAgentState(prisma, mappingId, {
      form: created.form,
      snapshot: payload,
      agentId: created.agentId,
      firstMessage: form.first_message ?? created.form?.first_message
    });
  }

  return { ...created, mappingId: mappingId ? Number(mappingId) : null, source: 'db' };
}

export async function createScreeningAgentPack({ prisma } = {}) {
  const existing = await listAgents();
  const created = [];

  for (const preset of SCREENING_AGENT_PRESETS) {
    const already = existing.find((agent) => agent.name === preset.payload.name);
    let agent;
    if (already) {
      logger.info({ agentId: already.agentId, name: already.name }, 'Screening agent already exists, skipping create');
      agent = {
        agentId: already.agentId,
        name: already.name,
        skipped: true
      };
    } else {
      agent = await createAgentFromPayload(structuredClone(preset.payload));
    }

    let mapping = null;
    if (prisma) {
      const existingMapping = await prisma.agentPhoneMapping.findFirst({
        where: { countryCode: preset.countryCode, isActive: true },
        orderBy: { priority: 'asc' }
      });
      if (existingMapping) {
        mapping = await prisma.agentPhoneMapping.update({
          where: { id: existingMapping.id },
          data: {
            agentId: agent.agentId,
            firstMessage: preset.payload.conversation_config.agent.first_message,
            timezone: preset.timezone,
            agentConfig: flattenAgentForForm(preset.payload),
            agentSnapshot: preset.payload
          }
        });
      }
    }

    created.push({
      countryCode: preset.countryCode,
      country: preset.country,
      language: preset.language,
      agentId: agent.agentId,
      name: agent.name,
      skipped: Boolean(agent.skipped),
      mappingId: mapping?.id ?? null,
      mappingUpdated: Boolean(mapping)
    });
  }

  return created;
}

export { getFormOptions };
