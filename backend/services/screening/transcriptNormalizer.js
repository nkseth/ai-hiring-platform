/**
 * Screening Transcript Normalizer
 *
 * Single source of truth for turning a stored `levelAttempt.rawData` payload into
 * something both the scenario validator and the AI prompt can consume.
 *
 * The webhook persists the transcript as `JSON.stringify(transcript)`
 * (routers/candidates/conversationRouter.js), so every downstream consumer was
 * previously handed a JSON *string* — braces, timestamps and `"message": null`
 * entries included. This module parses it once and produces clean speaker-labelled
 * text plus the language-independent metrics the validator needs.
 *
 * Language policy: the original text is preserved verbatim. No transliteration, no
 * script normalization, no stripping of non-ASCII. Metrics are script-agnostic so a
 * Devanagari, Thai or code-mixed transcript measures the same as an English one.
 */

const AGENT_LABEL = 'AI Agent';
const CANDIDATE_LABEL = 'Candidate';

// Intl.Segmenter is built into Node's ICU — no dependency. Unlike /\s+/ it counts
// words correctly in scripts that do not delimit words with spaces (Thai, Chinese,
// Japanese, Khmer, Lao).
let wordSegmenter = null;
try {
    wordSegmenter = new Intl.Segmenter(undefined, { granularity: 'word' });
} catch {
    wordSegmenter = null; // fall back to whitespace splitting below
}

/**
 * Script-agnostic word count.
 * @param {string} text
 * @returns {number}
 */
export function countWords(text) {
    if (!text) return 0;
    if (wordSegmenter) {
        let count = 0;
        for (const segment of wordSegmenter.segment(text)) {
            if (segment.isWordLike) count++;
        }
        return count;
    }
    return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Parses the timestamp forms seen in ElevenLabs payloads: numeric seconds,
 * `time_in_call_secs`, or the "m:ss" / "h:mm:ss" strings.
 * @param {*} value
 * @returns {number|null} seconds, or null when unparseable
 */
function parseTimestampSeconds(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'number' && Number.isFinite(value)) return value;

    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return null;

        if (/^\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);

        // "m:ss" or "h:mm:ss"
        const parts = trimmed.split(':');
        if (parts.length >= 2 && parts.length <= 3 && parts.every(p => /^\d+$/.test(p.trim()))) {
            return parts.reduce((acc, part) => acc * 60 + Number(part.trim()), 0);
        }
    }
    return null;
}

/**
 * Decides whether a transcript entry came from the candidate or the calling agent.
 * ElevenLabs uses `role: 'agent' | 'user'`; older/derived payloads use a `speaker`
 * string. Anything unrecognised is treated as the agent so that unknown turns can
 * never inflate the candidate-content metrics that gate analysis.
 * @param {Object} entry
 * @returns {boolean} true when the entry is candidate speech
 */
function isCandidateTurn(entry) {
    const role = typeof entry?.role === 'string' ? entry.role.toLowerCase().trim() : '';
    if (role === 'user' || role === 'candidate') return true;
    if (role === 'agent' || role === 'assistant' || role === 'ai') return false;

    const speaker = typeof entry?.speaker === 'string' ? entry.speaker.toLowerCase() : '';
    if (!speaker) return false;
    if (speaker.includes('agent') || speaker.includes('assistant') || speaker.includes('ai ')) return false;
    return speaker.includes('candidate') || speaker.includes('user');
}

/**
 * Extracts the spoken text from a transcript entry, tolerating the several field
 * names in use. Entries whose message is null — the calling agent emits these —
 * yield an empty string and are dropped by the caller.
 * @param {Object} entry
 * @returns {string}
 */
function extractMessage(entry) {
    if (typeof entry === 'string') return entry.trim();
    const raw = entry?.message ?? entry?.text ?? entry?.content ?? '';
    return typeof raw === 'string' ? raw.trim() : '';
}

/**
 * Coerces the stored transcript into an array of entries.
 * @param {*} transcript
 * @returns {Array}
 */
function parseTranscript(transcript) {
    if (!transcript) return [];
    if (Array.isArray(transcript)) return transcript;

    if (typeof transcript === 'string') {
        const trimmed = transcript.trim();
        if (!trimmed) return [];
        try {
            const parsed = JSON.parse(trimmed);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            // Not JSON — a pre-rendered readable transcript. Preserve it as a single
            // opaque turn rather than throwing; the caller degrades gracefully.
            return [{ speaker: 'unknown', message: trimmed }];
        }
    }
    return [];
}

/**
 * Normalizes a stored screening payload.
 *
 * @param {Object|string|Array|null} rawData - `levelAttempt.rawData`, or a bare
 *   transcript (string or array) for convenience in tests.
 * @returns {{
 *   text: string,
 *   turns: number,
 *   candidateTurns: number,
 *   candidateChars: number,
 *   candidateWordCount: number,
 *   wasInterrupted: boolean,
 *   durationSeconds: number,
 *   durationSource: string,
 *   isEmpty: boolean
 * }}
 */
export function normalizeTranscript(rawData) {
    const empty = {
        text: '',
        turns: 0,
        candidateTurns: 0,
        candidateChars: 0,
        candidateWordCount: 0,
        candidateText: '',
        wasInterrupted: false,
        durationSeconds: 0,
        durationSource: 'none',
        isEmpty: true
    };

    if (!rawData) return empty;

    // Accept either the full rawData object or a bare transcript.
    const isBareTranscript = typeof rawData === 'string' || Array.isArray(rawData);
    const container = isBareTranscript ? {} : rawData;
    const entries = parseTranscript(isBareTranscript ? rawData : rawData?.transcript);

    if (entries.length === 0) return empty;

    const lines = [];
    let candidateTurns = 0;
    let candidateChars = 0;
    let candidateWordCount = 0;
    const candidateMessages = [];
    let firstTimestamp = null;
    let lastTimestamp = null;

    for (const entry of entries) {
        const timestamp = parseTimestampSeconds(entry?.timestamp ?? entry?.time_in_call_secs);
        if (timestamp !== null) {
            if (firstTimestamp === null) firstTimestamp = timestamp;
            lastTimestamp = timestamp;
        }

        // Drop null/empty turns — the calling agent emits these and they are pure
        // noise to the model.
        const message = extractMessage(entry);
        if (!message) continue;

        const fromCandidate = isCandidateTurn(entry);
        lines.push(`${fromCandidate ? CANDIDATE_LABEL : AGENT_LABEL}: ${message}`);

        if (fromCandidate) {
            candidateTurns++;
            candidateChars += message.length;
            candidateWordCount += countWords(message);
            candidateMessages.push(message);
        }
    }

    if (lines.length === 0) return empty;

    // Duration: prefer what the provider reported over anything inferred. The
    // webhook writes `callDuration`; `duration` is accepted for older payloads.
    let durationSeconds = 0;
    let durationSource = 'none';

    const reported = Number(container?.callDuration ?? container?.duration);
    if (Number.isFinite(reported) && reported > 0) {
        durationSeconds = reported;
        durationSource = 'provider_metadata';
    } else if (firstTimestamp !== null && lastTimestamp !== null && lastTimestamp > firstTimestamp) {
        durationSeconds = lastTimestamp - firstTimestamp;
        durationSource = 'transcript_timestamps';
    }

    const lastEntry = entries[entries.length - 1];

    return {
        text: lines.join('\n'),
        turns: lines.length,
        candidateTurns,
        candidateChars,
        candidateWordCount,
        candidateText: candidateMessages.join(' '),
        wasInterrupted: lastEntry?.interrupted === true,
        durationSeconds,
        durationSource,
        isEmpty: false
    };
}

export default normalizeTranscript;
