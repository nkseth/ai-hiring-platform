import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENING_AGENT_PRESETS, getScreeningAgentPreset } from './screeningAgentPresets.js';

describe('screening agent presets', () => {
  it('covers US English, India Hinglish, and Mexico Spanish', () => {
    assert.equal(SCREENING_AGENT_PRESETS.length, 3);
    const us = getScreeningAgentPreset('US');
    const india = getScreeningAgentPreset('IN');
    const mexico = getScreeningAgentPreset('mx');
    assert.equal(us.payload.conversation_config.agent.language, 'en');
    assert.equal(india.payload.conversation_config.agent.language, 'hi');
    assert.equal(india.payload.conversation_config.agent.hinglish_mode, true);
    assert.equal(mexico.payload.conversation_config.agent.language, 'es');
    assert.match(india.payload.conversation_config.agent.first_message, /Namaste/);
    assert.match(mexico.payload.conversation_config.agent.first_message, /Hola/);
  });

  it('lets every agent hang up via the end_call system tool', () => {
    for (const { payload } of SCREENING_AGENT_PRESETS) {
      const { prompt } = payload.conversation_config.agent;
      assert.equal(prompt.built_in_tools.end_call.params.system_tool_type, 'end_call');
      assert.match(prompt.prompt, /end_call/);
    }
  });
});
