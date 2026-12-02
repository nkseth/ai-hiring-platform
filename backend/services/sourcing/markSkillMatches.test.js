/**
 * Run: node --test services/sourcing/markSkillMatches.test.js
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markDirectSkillMatches } from './markSkillMatches.js';

const job = { title: 'Calling Sales Executive', skills: ['Communication', 'Sales', 'Calling'] };

test('flags only skills that overlap the job, ignoring the model flag', () => {
  const out = markDirectSkillMatches({ skills: [
    { name: 'React.js', is_direct_match: true },
    { name: 'Sales Negotiation', is_direct_match: false },
    { name: 'Telecalling', is_direct_match: false },
    { name: 'Communication Skills', is_direct_match: false },
  ] }, job);
  assert.deepEqual(out.skills.map((s) => s.is_direct_match), [false, true, true, true]);
});

test('leaves the data untouched when the job has no title or skills', () => {
  const input = { skills: [{ name: 'x', is_direct_match: true }] };
  assert.equal(markDirectSkillMatches(input, {}), input);
});
