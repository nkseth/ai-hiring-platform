/**
 * Run: node --test services/sourcing/deriveCareerMetrics.test.js
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeCareerFromExperiences, deriveRisk, applyDerivedCareerMetrics, resumeStatesYears } from './deriveCareerMetrics.js';

const NOW = Date.parse('2026-10-01');

test('current role (empty end date) counts up to today — the production bug', () => {
  const r = computeCareerFromExperiences([
    { start_date: '2022-04-01', end_date: '' },
    { start_date: '2021-10-01', end_date: '2022-04-01' },
  ], NOW);
  assert.equal(r.totalYears, 5);
  assert.equal(r.gapMonths, 0);
});

test('overlapping roles are not double-counted', () => {
  const r = computeCareerFromExperiences([
    { start_date: '2022-05-01', end_date: '' },
    { start_date: '2023-04-01', end_date: '2024-05-01' },
  ], NOW);
  assert.equal(r.totalYears, 4.4);
});

test('gaps between roles are measured', () => {
  const r = computeCareerFromExperiences([
    { start_date: '2018-01-01', end_date: '2019-01-01' },
    { start_date: '2021-03-01', end_date: '2024-03-01' },
  ], NOW);
  assert.equal(r.totalYears, 4);
  assert.equal(r.gapMonths, 25); // 26 months apart minus the 1-month month-granularity tolerance
});

test('no usable dates returns null so the AI figure is kept', () => {
  assert.equal(computeCareerFromExperiences([{ start_date: '', end_date: '' }, {}], NOW), null);
  const kept = applyDerivedCareerMetrics({ experiences: [{}], career_summary: { total_work_experience_years: 7 }, job_fit_scores: {} }, NOW);
  assert.equal(kept.career_summary.total_work_experience_years, 7);
});

test('risk reflects stability, not fit', () => {
  assert.equal(deriveRisk({ experiences: [{}], career_summary: {}, job_fit_scores: { work_stability: 80 } }).level, 'LOW');
  const high = deriveRisk({ experiences: [{}], career_summary: { total_employment_gap_months: 18, number_of_job_changes_last_5_years: 4 }, job_fit_scores: { work_stability: 30 } });
  assert.equal(high.level, 'HIGH');
  assert.equal(high.reasons.length, 3);
  assert.equal(deriveRisk({ experiences: [], career_summary: {} }).level, 'UNKNOWN');
});

test('a total the resume states itself is kept; a computed one is replaced', () => {
  const data = { experiences: [{ start_date: '2014-01-01', end_date: '' }], career_summary: { total_work_experience_years: 8 }, job_fit_scores: {} };
  assert.equal(resumeStatesYears('Senior engineer with 8+ years of experience in payments', 8), true);
  assert.equal(resumeStatesYears('Joined in 2018. Team of 18 years old systems', 8), false);
  assert.equal(applyDerivedCareerMetrics(data, NOW, 'Senior engineer with 8+ years of experience').career_summary.total_work_experience_years, 8);
  assert.equal(applyDerivedCareerMetrics(data, NOW, 'no stated total here').career_summary.total_work_experience_years, 12.7);
});
