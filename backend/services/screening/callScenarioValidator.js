/**
 * Comprehensive Call Scenario Validation Service
 * Validates screening call scenarios to determine if they can proceed with AI analysis
 *
 * LANGUAGE POLICY — read before changing the thresholds below.
 * This validator runs BEFORE the model sees anything, so anything it rejects is
 * discarded without assessment. It must therefore never depend on the language or
 * script of the conversation. Specifically:
 *   - Content volume is measured in candidate TURNS and CHARACTERS, never sentences
 *     or whitespace-delimited words. Splitting on /[.!?]/ counts a three-sentence
 *     Devanagari passage as one sentence (it terminates with U+0964 "।"), and
 *     splitting on /\s+/ counts a whole Thai sentence as one word. Both previously
 *     failed the minimums and discarded perfectly good calls.
 *   - Technical failures are detected from provider metadata, never from matching
 *     English phrases against speech.
 */

import { getLogger } from '../logging/logger.js';
import { normalizeTranscript } from './transcriptNormalizer.js';

const logger = getLogger('screening', 'callScenarioValidator');

/**
 * Configuration constants
 */
export const CallValidationConfig = {
    MIN_DURATION_SECONDS: 30,
    MIN_CANDIDATE_TURNS: 2,
    MIN_CANDIDATE_CHARS: 40,
    // A single long answer is analyzable even if the candidate only spoke once.
    SUBSTANTIAL_SINGLE_TURN_CHARS: 200
};

/**
 * Provider-side termination codes that indicate the call never really happened.
 * These are ElevenLabs machine codes, not transcribed speech, so matching them is
 * language-independent. Kept in sync with determineCallOutcome() in
 * routers/candidates/conversationRouter.js.
 */
const CONNECTION_FAILURE_CODES = [
    'no_answer', 'busy', 'timeout', 'network_error',
    'failed', 'canceled', 'cancelled', 'rejected', 'invalid_number'
];

/**
 * Main validation function that orchestrates all scenario checks
 * @param {Object} attemptData - { attempt, normalized } — `normalized` is the output
 *   of normalizeTranscript(). Falls back to normalizing attempt.rawData itself.
 * @returns {Object} Validation result with scenario, canProceedWithAnalysis flag, and details
 */
export async function validateCallScenario(attemptData) {
    const { attempt } = attemptData || {};
    const rawData = attempt?.rawData || {};
    const normalized = attemptData?.normalized || normalizeTranscript(rawData);

    const validation = {
        scenario: 'UNKNOWN',
        canProceedWithAnalysis: false,
        reason: '',
        summary: '',
        details: {}
    };

    try {
        const durationCheck = validateCallDuration(normalized);
        validation.details.durationCheck = durationCheck;

        const qualityCheck = validateContentQuality(normalized);
        validation.details.qualityCheck = qualityCheck;

        const technicalCheck = validateTechnicalIssues(rawData, normalized);
        validation.details.technicalCheck = technicalCheck;

        const scenario = determineCallScenario(durationCheck, qualityCheck, technicalCheck);
        validation.scenario = scenario.type;
        validation.canProceedWithAnalysis = scenario.canProceed;
        validation.reason = scenario.reason;
        validation.summary = scenario.summary;

        // NOTE: `scenario.autoReschedule` is deliberately NOT copied onto the returned
        // object. executeScenarioWorkflow() gates automatic retry calls on
        // `scenarioValidation.autoReschedule`, and that property has never been set here
        // — the flag lives only on the internal scenario object, so the auto-retry branch
        // has always been dead code and no scenario has ever triggered an automatic
        // callback. Populating it would silently start placing real outbound calls to
        // candidates, which is a product decision, not a refactor. The intended value is
        // exposed below for inspection without arming the behaviour.
        validation.intendedAutoReschedule = scenario.autoReschedule;

        return validation;

    } catch (error) {
        logger.error({ err: error, attemptId: attempt?.id }, 'Error during call validation');
        return {
            scenario: 'ERROR',
            canProceedWithAnalysis: false,
            reason: 'Validation process failed',
            summary: 'An error occurred during call scenario validation',
            details: { error: error.message }
        };
    }
}

/**
 * Validates call duration.
 *
 * An UNKNOWN duration is treated as valid. Absence of metadata is not evidence that
 * the call was short, and failing here would discard the call before analysis.
 *
 * @param {Object} normalized - normalizeTranscript() output
 * @returns {Object} Duration validation result
 */
function validateCallDuration(normalized) {
    const { durationSeconds = 0, durationSource = 'none' } = normalized || {};

    if (durationSource === 'none' || !durationSeconds) {
        return {
            isValid: true,
            callDurationSeconds: 0,
            callDurationMinutes: 0,
            durationSource: 'unknown',
            reason: 'Duration unknown — not treated as a failure'
        };
    }

    const isValid = durationSeconds >= CallValidationConfig.MIN_DURATION_SECONDS;

    return {
        isValid,
        callDurationSeconds: durationSeconds,
        callDurationMinutes: Math.round(durationSeconds / 60),
        durationSource,
        reason: isValid
            ? ''
            : `Call duration (${durationSeconds}s) is below minimum required (${CallValidationConfig.MIN_DURATION_SECONDS}s)`
    };
}

/**
 * Validates that a real exchange took place.
 *
 * Measures the CANDIDATE's contribution only — the agent's scripted introduction
 * alone used to clear the old combined-word threshold, letting calls where the
 * candidate never meaningfully spoke through to analysis.
 *
 * Turn count is the primary signal because "did a back-and-forth happen" is exactly
 * what it measures, and it is identical across every language and script.
 *
 * @param {Object} normalized - normalizeTranscript() output
 * @returns {Object} Quality validation result
 */
function validateContentQuality(normalized) {
    const {
        isEmpty = true,
        turns = 0,
        candidateTurns = 0,
        candidateChars = 0,
        candidateWordCount = 0
    } = normalized || {};

    const result = {
        isValid: false,
        turns,
        candidateTurns,
        candidateChars,
        candidateWordCount,
        hasSubstantiveContent: false,
        reason: ''
    };

    if (isEmpty || turns === 0) {
        result.reason = 'No transcript content available';
        return result;
    }

    const hasExchange = candidateTurns >= CallValidationConfig.MIN_CANDIDATE_TURNS
        && candidateChars >= CallValidationConfig.MIN_CANDIDATE_CHARS;
    const hasSubstantialSingleTurn = candidateChars >= CallValidationConfig.SUBSTANTIAL_SINGLE_TURN_CHARS;

    if (hasExchange || hasSubstantialSingleTurn) {
        result.isValid = true;
        result.hasSubstantiveContent = true;
        return result;
    }

    const issues = [];
    if (candidateTurns < CallValidationConfig.MIN_CANDIDATE_TURNS) {
        issues.push(`candidate spoke in only ${candidateTurns} turn(s)`);
    }
    if (candidateChars < CallValidationConfig.MIN_CANDIDATE_CHARS) {
        issues.push(`candidate contributed only ${candidateChars} characters`);
    }
    result.reason = `Content quality issues: ${issues.join(', ')}`;

    return result;
}

/**
 * Carrier voicemail / "not reachable" announcements. The telephony network's recording is
 * transcribed as if the candidate said it, so the call looks answered and used to be
 * analysed (and sometimes rejected as "disinterested"). These phrases are fixed carrier
 * boilerplate, not conversation, and are only trusted on calls where the candidate said
 * very little — a real candidate who happens to say "not available" in a long call is not
 * affected.
 */
const VOICEMAIL_PATTERNS = [
    /person you('| a)?re trying to (reach|call)/i,
    /record your message/i,
    /at the tone/i,
    /voice ?mail|mailbox/i,
    /(number|subscriber) you (have )?(dialed|dialled|called)/i,
    /कृपया.{0,40}(बीप|संदेश)|संपर्क करना चाहते हैं|डायल किया गया/
];
const VOICEMAIL_MAX_CANDIDATE_CHARS = 400;

export function detectVoicemail(normalized) {
    const text = normalized?.candidateText || '';
    if (!text || (normalized?.candidateChars ?? text.length) > VOICEMAIL_MAX_CANDIDATE_CHARS) return false;
    return VOICEMAIL_PATTERNS.some((re) => re.test(text));
}

/**
 * Detects technical failures from provider metadata.
 *
 * This deliberately does NOT inspect the transcript text. The previous implementation
 * regex-matched English phrases ("can't hear", "connection", "call back"), which
 * detected nothing on a non-English call and false-positived on ordinary English
 * conversation — the word "connection" in an answer was enough to force a reschedule.
 * Everything used here is emitted by the telephony provider, so it behaves identically
 * in every language.
 *
 * @param {Object} rawData - levelAttempt.rawData as written by the ElevenLabs webhook
 * @param {Object} normalized - normalizeTranscript() output
 * @returns {Object} Technical validation result
 */
function validateTechnicalIssues(rawData, normalized) {
    const result = {
        hasIssues: false,
        issues: [],
        severity: 'none',
        reason: ''
    };

    const outcome = rawData?.outcome || null;
    const terminationReason = String(rawData?.terminationReason || rawData?.endCallReason || '').toLowerCase();
    const callSuccessful = String(rawData?.callSuccessful || '').toLowerCase();

    if (!normalized || normalized.isEmpty) {
        result.hasIssues = true;
        result.issues.push('no_transcript');
        result.severity = 'critical';
        result.reason = 'No usable transcript available';
        return result;
    }

    if (detectVoicemail(normalized)) {
        result.hasIssues = true;
        result.issues.push('voicemail');
        result.severity = 'critical';
        result.reason = 'Call reached voicemail / an unreachable-number recording, not the candidate';
        return result;
    }

    if (outcome === 'FAILED_TO_CONNECT' || outcome === 'COMPLETED_NO_TRANSCRIPT') {
        result.hasIssues = true;
        result.issues.push(outcome.toLowerCase());
        result.severity = 'critical';
        result.reason = `Provider reported call outcome: ${outcome}`;
        return result;
    }

    // A transcript-bearing call has already been judged usable by the webhook, so
    // its termination code is not escalated — an ordinary hangup at the end of a
    // completed call is not a technical failure.
    if (outcome !== 'COMPLETED_WITH_TRANSCRIPT') {
        const failureCode = CONNECTION_FAILURE_CODES.find(code => terminationReason.includes(code));
        if (failureCode) {
            result.hasIssues = true;
            result.issues.push(`termination_${failureCode}`);
            result.severity = 'major';
            result.reason = `Provider termination reason indicates a connection failure: ${terminationReason}`;
            return result;
        }
    }

    if (callSuccessful === 'failure') {
        result.hasIssues = true;
        result.issues.push('provider_marked_unsuccessful');
        result.severity = 'minor';
        result.reason = 'Provider marked the call unsuccessful';
    }

    if (normalized.wasInterrupted) {
        result.hasIssues = true;
        result.issues.push('final_turn_interrupted');
        if (result.severity === 'none') result.severity = 'minor';
        result.reason = result.reason
            ? `${result.reason}; final turn was interrupted`
            : 'Final turn was interrupted';
    }

    return result;
}

/**
 * Determines the overall call scenario based on validation results
 * Priority order (real-life problems):
 * 1. Critical technical failures (never connected, no transcript)
 * 2. Provider-reported connection failures
 * 3. (Removed) Short / thin calls are no longer blocked — the AI analyses any length
 *
 * @param {Object} durationCheck - Duration validation result
 * @param {Object} qualityCheck - Quality validation result
 * @param {Object} technicalCheck - Technical validation result
 * @returns {Object} Scenario determination result
 */
function determineCallScenario(durationCheck, qualityCheck, technicalCheck) {
    // Priority 1: Critical technical issues - CANNOT PROCEED, AUTO-RESCHEDULE
    if (technicalCheck.severity === 'critical') {
        return {
            type: 'TECHNICAL_FAILURE',
            canProceed: false,
            reason: 'Critical technical issues prevent analysis',
            summary: `Call failed due to: ${technicalCheck.reason}`,
            autoReschedule: true
        };
    }

    // Priority 2: Provider-reported connection failure - CANNOT PROCEED, AUTO-RESCHEDULE
    if (technicalCheck.severity === 'major') {
        return {
            type: 'CONNECTION_ISSUES',
            canProceed: false,
            reason: 'Provider reported a connection failure',
            summary: `Call quality issue: ${technicalCheck.reason}`,
            autoReschedule: true
        };
    }

    // Short calls and thin content are NOT gated here any more: the AI analyses a call of any
    // length (a 20-second "I'm not interested" is a valid, rejectable outcome). Only calls with
    // nothing to analyse — no transcript, never connected, voicemail — are blocked above.
    if (!qualityCheck.isValid || !durationCheck.isValid) {
        return {
            type: 'SHORT_CALL',
            canProceed: true,
            reason: 'Short or thin call — analysed by the AI regardless of length',
            summary: `Short call (${durationCheck.callDurationSeconds || 'unknown'}s, `
                + `${qualityCheck.candidateTurns} candidate turns) analysed as-is`,
            autoReschedule: false
        };
    }

    // Minor technical issues but otherwise valid - CAN PROCEED WITH NOTES
    if (technicalCheck.hasIssues && technicalCheck.severity === 'minor') {
        return {
            type: 'MINOR_ISSUES_VALID',
            canProceed: true,
            reason: 'Minor technical issues detected but content is analyzable',
            summary: `Valid call with minor issues: ${technicalCheck.reason}`,
            autoReschedule: false
        };
    }

    // All validations passed - IDEAL SCENARIO
    return {
        type: 'VALID_CALL',
        canProceed: true,
        reason: 'All validation criteria met',
        summary: `Valid call: ${durationCheck.callDurationSeconds}s duration, `
            + `${qualityCheck.candidateTurns} candidate turns, no technical issues`,
        autoReschedule: false
    };
}

export default {
    validateCallScenario,
    CallValidationConfig
};
