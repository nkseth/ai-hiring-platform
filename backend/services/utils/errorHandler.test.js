/**
 * Run: node --test services/utils/errorHandler.test.js
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { UnrecoverableError } from 'bullmq';
import { isUnrecoverableError, getUnrecoverableErrorMessage } from './errorHandler.js';

describe('isUnrecoverableError', () => {
    test('true for a raw UnrecoverableError', () => {
        assert.equal(isUnrecoverableError(new UnrecoverableError('bad data')), true);
    });

    test('true for progressTracker\'s wrapped shape (originalError instanceof UnrecoverableError)', () => {
        const wrapped = new Error('wrapped message');
        wrapped.originalError = new UnrecoverableError('bad data');
        assert.equal(isUnrecoverableError(wrapped), true);
    });

    test('true for a message containing UNRECOVERABLE', () => {
        assert.equal(isUnrecoverableError(new Error('VALIDATION_UNRECOVERABLE_ERROR: bad doc')), true);
    });

    test('false for a plain transient error', () => {
        assert.equal(isUnrecoverableError(new Error('network timeout')), false);
    });
});

describe('getUnrecoverableErrorMessage', () => {
    test('unwraps originalError.message when present', () => {
        const wrapped = new Error('wrapped message');
        wrapped.originalError = new UnrecoverableError('real reason');
        assert.equal(getUnrecoverableErrorMessage(wrapped), 'real reason');
    });

    test('falls back to error.message when there is no originalError', () => {
        assert.equal(getUnrecoverableErrorMessage(new Error('plain reason')), 'plain reason');
    });
});
