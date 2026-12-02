import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { getAgent, updateAgent, listAgents } from './agentConfigService.js';

const storedForm = { name: 'India screener', first_message: 'Hi from HireFlow' };

function prismaWithMapping(mapping) {
  const updates = [];
  return {
    updates,
    agentPhoneMapping: {
      findUnique: async () => mapping,
      findFirst: async () => mapping,
      findMany: async () => (mapping ? [mapping] : []),
      update: async ({ data }) => {
        updates.push(data);
        return { ...mapping, ...data };
      }
    }
  };
}

describe('phone agent config is stored in HireFlow', () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.ELEVENLABS_API_KEY;

  beforeEach(() => {
    process.env.ELEVENLABS_API_KEY = 'test-key';
    global.fetch = async () => {
      throw new Error('ElevenLabs should not be called when config is in the database');
    };
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env.ELEVENLABS_API_KEY = originalKey;
  });

  it('getAgent returns the database form and does not read ElevenLabs', async () => {
    const prisma = prismaWithMapping({
      id: 12,
      agentId: 'agent_in',
      firstMessage: 'Hi from HireFlow',
      agentConfig: storedForm,
      agentSnapshot: { name: 'India screener' }
    });

    const result = await getAgent('agent_in', { prisma, mappingId: 12 });
    assert.equal(result.source, 'db');
    assert.equal(result.form.name, 'India screener');
    assert.equal(result.mappingId, 12);
  });

  it('updateAgent writes the form to the mapping before pushing to ElevenLabs', async () => {
    const prisma = prismaWithMapping({
      id: 12,
      agentId: 'agent_in',
      firstMessage: 'Hi from HireFlow',
      agentConfig: storedForm,
      agentSnapshot: { name: 'India screener', conversation_config: { agent: { first_message: 'Hi from HireFlow' } } }
    });

    const fetchCalls = [];
    global.fetch = async (url, options = {}) => {
      fetchCalls.push({ url: String(url), method: options.method || 'GET', body: options.body });
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ agent_id: 'agent_in' })
      };
    };

    const nextForm = { ...storedForm, first_message: 'Hello, is now a good time?' };
    const result = await updateAgent('agent_in', nextForm, { prisma, mappingId: 12 });

    assert.equal(result.source, 'db');
    assert.equal(prisma.updates.length, 1);
    assert.equal(prisma.updates[0].agentConfig.first_message, 'Hello, is now a good time?');
    assert.equal(prisma.updates[0].firstMessage, 'Hello, is now a good time?');
    assert.equal(fetchCalls.length, 1);
    assert.match(fetchCalls[0].url, /\/v1\/convai\/agents\/agent_in/);
    assert.equal(fetchCalls[0].method, 'PATCH');
  });

  it('listAgents lists ElevenLabs agents and attaches country/phone from mappings', async () => {
    const prisma = prismaWithMapping({
      id: 12,
      agentId: 'agent_in',
      countryCode: 'IN',
      country: 'India',
      timezone: 'Asia/Kolkata',
      phoneNumber: '+919999999999',
      phoneNoId: 'phnum_in',
      isActive: true,
      agentConfig: storedForm
    });

    global.fetch = async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        agents: [
          { agent_id: 'agent_in', name: 'India live', tags: [] },
          { agent_id: 'agent_us', name: 'US live', tags: [] }
        ]
      })
    });

    const agents = await listAgents({ prisma });
    assert.equal(agents.length, 2);
    const india = agents.find((agent) => agent.agentId === 'agent_in');
    const usa = agents.find((agent) => agent.agentId === 'agent_us');
    assert.equal(india.connected, true);
    assert.equal(india.country, 'India');
    assert.equal(india.phoneNoId, 'phnum_in');
    assert.equal(india.mappingId, 12);
    assert.equal(usa.connected, false);
    assert.equal(usa.phoneNumber, null);
  });
});
