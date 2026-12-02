/**
 * Run: node --test services/screening/jobScreeningQuestions.test.js
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { getJobScreeningQuestionsText } from './jobScreeningQuestions.js';

function makePrisma(links) {
  return { jobQuestionnaireLink: { findMany: async () => links } };
}

describe('getJobScreeningQuestionsText', () => {
  test('returns empty string when jobId is missing', async () => {
    assert.equal(await getJobScreeningQuestionsText(makePrisma([]), null), '');
  });

  test('returns empty string when the job has no linked questions', async () => {
    assert.equal(await getJobScreeningQuestionsText(makePrisma([]), 7), '');
  });

  test('renders a numbered list with options and optional markers', async () => {
    const prisma = makePrisma([
      { isRequired: true, questionnaire: { question: 'Years of React?', options: null } },
      { isRequired: false, questionnaire: { question: 'Preferred stack?', options: ['MERN', 'MEAN'] } },
    ]);
    const text = await getJobScreeningQuestionsText(prisma, 7);
    assert.equal(
      text,
      '1. Years of React?\n2. Preferred stack? (options: MERN, MEAN) [optional]'
    );
  });
});
