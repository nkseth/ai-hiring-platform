import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { flattenAgentForForm, applyFormToAgent } from './agentConfigFields.js';

describe('ElevenLabs agent form mapping', () => {
  it('flattens nested conversation_config and round-trips mapped fields', () => {
    const agent = {
      name: 'Screener',
      tags: ['prod', 'in'],
      conversation_config: {
        agent: {
          first_message: 'Hi {{candidate}}',
          language: 'en',
          hinglish_mode: false,
          prompt: {
            prompt: 'You are a screener.',
            llm: 'gpt-4o-mini',
            temperature: 0.2,
            tool_ids: ['tool_1']
          }
        },
        tts: { voice_id: 'voice_abc', model_id: 'eleven_flash_v2', stability: 0.5 },
        asr: { provider: 'scribe_realtime', keywords: ['HireFlow'] },
        turn: { turn_eagerness: 'normal', turn_timeout: 7 },
        conversation: { max_duration_seconds: 600, text_only: false }
      },
      platform_settings: { privacy: { record_voice: true } }
    };

    const form = flattenAgentForForm(agent);
    assert.equal(form.name, 'Screener');
    assert.equal(form.tags, 'prod, in');
    assert.equal(form.first_message, 'Hi {{candidate}}');
    assert.equal(form.llm, 'gpt-4o-mini');
    assert.equal(form.voice_id, 'voice_abc');
    assert.equal(form.keywords, 'HireFlow');
    assert.match(form.platform_settings, /record_voice/);

    form.first_message = 'Hello there';
    form.tags = 'prod, us';
    form.temperature = '0.4';
    form.hinglish_mode = true;
    form.record_voice = false;
    form.platform_settings = JSON.stringify({ privacy: { record_voice: false } });

    const payload = applyFormToAgent(agent, form);
    assert.equal(payload.name, 'Screener');
    assert.deepEqual(payload.tags, ['prod', 'us']);
    assert.equal(payload.conversation_config.agent.first_message, 'Hello there');
    assert.equal(payload.conversation_config.agent.prompt.temperature, 0.4);
    assert.equal(payload.conversation_config.agent.hinglish_mode, true);
    assert.equal(payload.conversation_config.tts.voice_id, 'voice_abc');
    assert.equal(payload.platform_settings.privacy.record_voice, false);
    assert.equal(form.knowledge_base, '');
    form.knowledge_base = JSON.stringify([{ type: 'file', name: 'JD', id: 'kb_1' }]);
    const withKb = applyFormToAgent(agent, form);
    assert.equal(withKb.conversation_config.agent.prompt.knowledge_base[0].id, 'kb_1');
  });

  it('omits blank optional strings so ElevenLabs enums are not sent empty', () => {
    const payload = applyFormToAgent(
      { name: 'x', conversation_config: { agent: { prompt: { prompt: 'hi', llm: 'gpt-4o-mini' } } } },
      { reasoning_effort: '', soft_timeout_message: '', first_message: 'Hello' }
    );
    assert.equal(payload.conversation_config.agent.first_message, 'Hello');
    assert.equal(payload.conversation_config.agent.prompt.reasoning_effort, undefined);
    assert.equal(payload.conversation_config.turn?.soft_timeout_config?.message, undefined);
  });

  it('rejects invalid platform_settings JSON', () => {
    assert.throws(
      () => applyFormToAgent({}, { platform_settings: '{bad' }),
      SyntaxError
    );
  });
});
