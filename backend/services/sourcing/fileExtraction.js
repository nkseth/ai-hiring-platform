/**
 * Resume text extraction.
 *
 * Primary: the self-hosted Unstructured service (RESUME_PARSER_URL).
 * Fallback: LlamaParse (LlamaIndex Cloud) REST API v2 — used automatically whenever Unstructured is
 * unconfigured or fails (down, timing out, auth error, empty result) and LLAMA_CLOUD_API_KEY is set.
 * LlamaParse docs: https://developers.llamaindex.ai/python/cloud/llamaparse/api-v2-guide/
 *
 * The resume is downloaded once and handed to whichever extractor runs. File-level problems
 * (download failure, too large, empty) fail immediately — a second parser can't fix those.
 */
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB hard limit
const UNSTRUCTURED_TIMEOUT_MS = 60_000; // fail over instead of hanging on a dead service
const LLAMA_BASE_URL = 'https://api.cloud.llamaindex.ai';
const LLAMA_POLL_INTERVAL_MS = 2000;
const LLAMA_MAX_WAIT_MS = 120_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Mask token-like strings — extraction errors are stored on attempts and shown to users. */
const redact = (text) => String(text || '').replace(/[A-Za-z0-9_-]{24,}/g, '[redacted]').slice(0, 200);

async function downloadResume(fileUrl) {
    const fetch = (await import('node-fetch')).default;

    const response = await fetch(fileUrl);
    if (!response.ok) {
        throw new Error(`Failed to download file: ${response.status}`);
    }

    // S20 fix: Guard against oversized files before loading into memory
    const contentLength = parseInt(response.headers.get('content-length') || '0', 10);
    if (contentLength > MAX_FILE_SIZE) {
        throw new Error(`File too large (${(contentLength / 1024 / 1024).toFixed(1)}MB). Maximum allowed: ${MAX_FILE_SIZE / 1024 / 1024}MB`);
    }
    console.log('File download response status:', response.status, 'Content-Length:', contentLength);

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_FILE_SIZE) {
        throw new Error(`Downloaded file too large (${(buffer.length / 1024 / 1024).toFixed(1)}MB). Maximum allowed: ${MAX_FILE_SIZE / 1024 / 1024}MB`);
    }
    if (buffer.length === 0) {
        throw new Error('Downloaded file is empty (0 bytes). The resume may not have been uploaded correctly.');
    }

    const contentType = response.headers.get('content-type') || 'application/pdf';
    const isPdf = buffer.subarray(0, 4).toString() === '%PDF' || contentType.includes('pdf');
    const extension = isPdf ? '.pdf' : (contentType.includes('word') || contentType.includes('officedocument')) ? '.docx' : '.txt';
    return { buffer, contentType, filename: `resume${extension}` };
}

/** Primary extractor: self-hosted Unstructured. */
export async function extractWithUnstructured({ buffer, contentType, filename }) {
    if (!process.env.RESUME_PARSER_URL) {
        throw new Error('RESUME_PARSER_URL is not configured');
    }
    const { FormData, File } = await import('formdata-node');
    const fetch = (await import('node-fetch')).default;

    const formData = new FormData();
    formData.append('files', new File([buffer], filename, { type: contentType }));
    formData.append('strategy', 'hi_res'); // Use hi_res strategy for accurate text extraction

    const response = await fetch(process.env.RESUME_PARSER_URL, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(UNSTRUCTURED_TIMEOUT_MS),
        headers: {
            'Accept': 'application/json',
            ...(process.env.UNSTRUCTURED_API_KEY && { 'unstructured-api-key': process.env.UNSTRUCTURED_API_KEY })
        }
    });
    console.log('Unstructured API response status:', response.status);
    if (!response.ok) {
        // The parser echoes the API key back in its 401 body — never include the body for auth failures.
        const authFailure = response.status === 401 || response.status === 403;
        const detail = authFailure ? 'authentication failed' : redact(await response.text().catch(() => 'Unable to read error body'));
        throw new Error(`Unstructured API failed with status ${response.status}: ${detail}`);
    }

    const result = await response.json();
    if (!Array.isArray(result)) {
        throw new Error(`Unexpected response format from unstructured API: ${redact(JSON.stringify(result))}`);
    }
    // Extract text content, filtering out elements with no text
    const text = result.map((element) => element.text).filter((t) => t != null && t.trim() !== '').join('\n');
    if (!text) {
        throw new Error('Unstructured API returned no extractable text content');
    }
    return text;
}

/**
 * Fallback extractor: LlamaParse.
 * Options exist for tests; production callers pass only the file.
 */
export async function extractWithLlamaParse(
    { buffer, contentType, filename },
    {
        fetchImpl = fetch,
        apiKey = process.env.LLAMA_CLOUD_API_KEY,
        tier = process.env.LLAMAPARSE_TIER || 'cost_effective',
        pollIntervalMs = LLAMA_POLL_INTERVAL_MS,
        maxWaitMs = LLAMA_MAX_WAIT_MS
    } = {}
) {
    if (!apiKey) {
        throw new Error('LLAMA_CLOUD_API_KEY is not configured');
    }
    const authHeaders = { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' };

    const form = new FormData();
    form.append('file', new Blob([buffer], { type: contentType }), filename);
    form.append('configuration', JSON.stringify({ tier, version: 'latest' }));

    const upload = await fetchImpl(`${LLAMA_BASE_URL}/api/v2/parse/upload`, { method: 'POST', headers: authHeaders, body: form });
    if (!upload.ok) {
        const detail = upload.status === 401 || upload.status === 403 ? 'authentication failed' : redact(await upload.text().catch(() => ''));
        throw new Error(`LlamaParse upload failed with status ${upload.status}: ${detail}`);
    }
    const { id: jobId } = await upload.json();
    if (!jobId) {
        throw new Error('LlamaParse upload returned no job id');
    }

    const deadline = Date.now() + maxWaitMs;
    while (true) {
        const poll = await fetchImpl(`${LLAMA_BASE_URL}/api/v2/parse/${jobId}?expand=text_full`, { headers: authHeaders });
        if (!poll.ok) {
            throw new Error(`LlamaParse status check failed with status ${poll.status}: ${redact(await poll.text().catch(() => ''))}`);
        }
        const result = await poll.json();
        const status = result?.job?.status;

        if (status === 'COMPLETED') {
            const text = typeof result.text_full === 'string' ? result.text_full.trim() : '';
            if (!text) {
                throw new Error('LlamaParse returned no extractable text content');
            }
            return text;
        }
        if (status === 'FAILED' || status === 'CANCELLED') {
            throw new Error(`LlamaParse job ${status.toLowerCase()}: ${redact(result?.job?.error_message || 'no details')}`);
        }
        if (Date.now() + pollIntervalMs > deadline) {
            throw new Error(`LlamaParse did not finish within ${maxWaitMs / 1000}s`);
        }
        await sleep(pollIntervalMs);
    }
}

/**
 * Try each extractor in order; the first that returns text wins. Fallbacks that aren't configured are
 * skipped silently, and if everything fails the error names every attempt.
 * @param {object} file - { buffer, contentType, filename }
 * @param {Array<{ name: string, run: Function, enabled?: boolean }>} extractors
 */
export async function extractWithFallback(file, extractors) {
    const failures = [];
    for (const { name, run, enabled = true } of extractors) {
        if (!enabled) continue;
        try {
            const text = await run(file);
            if (failures.length > 0) {
                console.warn(`[fileExtraction] ${failures[0]} — recovered using ${name}`);
            }
            return text;
        } catch (error) {
            console.error(`[fileExtraction] ${name} failed:`, error.message);
            failures.push(`${name}: ${error.message}`);
        }
    }
    throw new Error(failures.length ? failures.join(' | ') : 'No resume text extractor is configured');
}

export async function extractFileContent(fileUrl) {
    try {
        const file = await downloadResume(fileUrl);
        return await extractWithFallback(file, [
            { name: 'Unstructured', run: extractWithUnstructured },
            // Only used when Unstructured fails; skipped entirely until a LlamaCloud key is configured.
            { name: 'LlamaParse', run: (f) => extractWithLlamaParse(f), enabled: Boolean(process.env.LLAMA_CLOUD_API_KEY) }
        ]);
    } catch (error) {
        console.error('[fileExtraction] Extraction failed:', error.message);
        throw new Error(`File content extraction failed: ${error.message}`);
    }
}
