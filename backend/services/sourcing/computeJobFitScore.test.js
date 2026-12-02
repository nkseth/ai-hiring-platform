import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { averageJobFitComponents, applyComputedJobFitScore } from './computeJobFitScore.js';

describe('averageJobFitComponents', () => {
  test('returns the rounded mean of all seven components', () => {
    assert.equal(
      averageJobFitComponents({
        skills_relevance: 10,
        experience_relevance: 20,
        education_relevance: 30,
        achievements_impact: 40,
        career_progression: 50,
        work_stability: 60,
        cultural_fit: 70,
      }),
      40
    );
  });

  test('ignores missing components', () => {
    assert.equal(
      averageJobFitComponents({
        skills_relevance: 10,
        experience_relevance: 20,
      }),
      15
    );
  });

  test('returns 0 when nothing is scorable', () => {
    assert.equal(averageJobFitComponents({}), 0);
    assert.equal(averageJobFitComponents({ overall_score: 99 }), 0);
  });
});

describe('applyComputedJobFitScore', () => {
  test('overrides AI overall and jobFitScore with the component average', () => {
    const result = applyComputedJobFitScore({
      jobFitScore: 35,
      job_fit_scores: {
        skills_relevance: 8,
        experience_relevance: 12,
        education_relevance: 20,
        achievements_impact: 10,
        career_progression: 15,
        work_stability: 80,
        cultural_fit: 15,
        overall_score: 35,
      },
    });

    assert.equal(result.jobFitScore, 23);
    assert.equal(result.job_fit_scores.overall_score, 23);
  });
});

describe('achievements with nothing listed', () => {
  const scores = { skills_relevance: 80, experience_relevance: 80, education_relevance: 80, achievements_impact: 0, career_progression: 80, work_stability: 80, cultural_fit: 80 };

  test('a zero achievements score is ignored when the resume lists no achievements', () => {
    const result = applyComputedJobFitScore({ achievements: [], job_fit_scores: scores });
    assert.equal(result.jobFitScore, 80);
  });

  test('a zero achievements score still counts when achievements exist', () => {
    const result = applyComputedJobFitScore({ achievements: [{ title: 'x' }], job_fit_scores: scores });
    assert.equal(result.jobFitScore, 69);
  });

  test('payloads without an achievements array keep the plain average', () => {
    assert.equal(applyComputedJobFitScore({ job_fit_scores: scores }).jobFitScore, 69);
  });
});

describe('candidates with no work history', () => {
  test('stability and progression are left out instead of dragging a fresher to zero', () => {
    const result = applyComputedJobFitScore({
      achievements: [], experiences: [],
      job_fit_scores: { skills_relevance: 60, experience_relevance: 0, education_relevance: 100, achievements_impact: 0, career_progression: 0, work_stability: 0, cultural_fit: 70 },
    });
    assert.equal(result.jobFitScore, 58); // mean of skills 60, experience 0, education 100, culture 70
  });
});
