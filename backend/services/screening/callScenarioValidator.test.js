/**
 * Run: node --test services/screening/callScenarioValidator.test.js
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTranscript } from './transcriptNormalizer.js';
import { validateCallScenario, detectVoicemail } from './callScenarioValidator.js';

const call = (turns, extra = {}) => ({
    transcript: JSON.stringify(turns.map(([role, message], i) => ({ role, message, time_in_call_secs: i * 10 }))),
    callDuration: 76, outcome: 'COMPLETED_WITH_TRANSCRIPT', ...extra
});

test('voicemail greeting is detected and blocks AI analysis', async () => {
    const rawData = call([
        ['agent', 'Hello, am I talking to Abhay?'],
        ['user', 'The person you are trying to reach is not available. At the tone, please record your message.']
    ]);
    const normalized = normalizeTranscript(rawData);
    assert.equal(detectVoicemail(normalized), true);
    const v = await validateCallScenario({ attempt: { rawData }, normalized });
    assert.equal(v.canProceedWithAnalysis, false);
    assert.ok(v.details.technicalCheck.issues.includes('voicemail'));
});

test('a real conversation is not treated as voicemail', async () => {
    const rawData = call([
        ['agent', 'Hi, is this a good time?'],
        ['user', 'Yes, I am interested in the role.'],
        ['agent', 'Tell me about your experience.'],
        ['user', 'I have five years in sales and I am usually not available in the mornings, please leave a message by email.']
    ]);
    assert.equal(detectVoicemail(normalizeTranscript(rawData)), false);
});

test('a long call that quotes a voicemail phrase is not voicemail', () => {
    const long = 'x '.repeat(300) + 'at the tone';
    assert.equal(detectVoicemail({ candidateText: long, candidateChars: long.length }), false);
});

test('a very short call with candidate speech is still analysed by the AI', async () => {
    const rawData = call([
        ['agent', 'Hello, am I talking to Abhay?'],
        ['user', "I'm not interested."]
    ], { callDuration: 12 });
    const normalized = normalizeTranscript(rawData);
    const v = await validateCallScenario({ attempt: { rawData }, normalized });
    assert.equal(v.canProceedWithAnalysis, true);
    assert.equal(v.scenario, 'SHORT_CALL');
});

test('no transcript at all is still blocked (nothing to analyse)', async () => {
    const rawData = { callDuration: 20, outcome: 'COMPLETED_NO_TRANSCRIPT' };
    const v = await validateCallScenario({ attempt: { rawData }, normalized: normalizeTranscript(rawData) });
    assert.equal(v.canProceedWithAnalysis, false);
});
