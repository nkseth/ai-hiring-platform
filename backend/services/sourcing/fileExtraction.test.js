/**
 * Run: node --test services/sourcing/fileExtraction.test.js
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractWithFallback, extractWithLlamaParse } from './fileExtraction.js';

const file = { buffer: Buffer.from('%PDF-1.4 fake'), contentType: 'application/pdf', filename: 'resume.pdf' };

test('uses the primary extractor and never touches the fallback when it works', async () => {
    let fallbackCalls = 0;
    const text = await extractWithFallback(file, [
        { name: 'Unstructured', run: async () => 'primary text' },
        { name: 'LlamaParse', run: async () => { fallbackCalls++; return 'fallback text'; } },
    ]);
    assert.equal(text, 'primary text');
    assert.equal(fallbackCalls, 0);
});

test('falls back to LlamaParse when Unstructured fails (e.g. HTTP 530)', async () => {
    const text = await extractWithFallback(file, [
        { name: 'Unstructured', run: async () => { throw new Error('Unstructured API failed with status 530'); } },
        { name: 'LlamaParse', run: async () => 'fallback text' },
    ]);
    assert.equal(text, 'fallback text');
});

test('a fallback that is not configured is skipped and the original error is reported', async () => {
    await assert.rejects(
        extractWithFallback(file, [
            { name: 'Unstructured', run: async () => { throw new Error('status 530'); } },
            { name: 'LlamaParse', run: async () => 'never', enabled: false },
        ]),
        (e) => e.message === 'Unstructured: status 530'
    );
});

test('when both fail, the error names both attempts', async () => {
    await assert.rejects(
        extractWithFallback(file, [
            { name: 'Unstructured', run: async () => { throw new Error('status 530'); } },
            { name: 'LlamaParse', run: async () => { throw new Error('job failed'); } },
        ]),
        (e) => /Unstructured: status 530 \| LlamaParse: job failed/.test(e.message)
    );
});

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
const llamaFetch = (handlers) => {
    const calls = [];
    const impl = async (url, init) => {
        calls.push({ url: String(url), init });
        for (const [match, handler] of handlers) if (String(url).includes(match)) return handler();
        throw new Error('unexpected ' + url);
    };
    impl.calls = calls;
    return impl;
};
const llamaOpts = (fetchImpl) => ({ fetchImpl, apiKey: 'test-key', pollIntervalMs: 1, maxWaitMs: 200 });

test('LlamaParse: uploads, polls until COMPLETED and returns text_full', async () => {
    let polls = 0;
    const f = llamaFetch([
        ['/parse/upload', () => json({ id: 'job-1', status: 'PENDING' })],
        ['/parse/job-1', () => json(++polls < 2 ? { job: { status: 'RUNNING' } } : { job: { status: 'COMPLETED' }, text_full: '  Jane Doe\nNode.js  ' })],
    ]);
    assert.equal(await extractWithLlamaParse(file, llamaOpts(f)), 'Jane Doe\nNode.js');
    const upload = f.calls[0];
    assert.equal(upload.init.headers.Authorization, 'Bearer test-key');
    assert.match(String(upload.init.body.get('configuration')), /cost_effective/);
});

test('LlamaParse: failed job, auth failure and timeout all surface cleanly', async () => {
    await assert.rejects(extractWithLlamaParse(file, llamaOpts(llamaFetch([
        ['/parse/upload', () => json({ id: 'j2' })],
        ['/parse/j2', () => json({ job: { status: 'FAILED', error_message: 'bad pdf' } })],
    ]))), /job failed: bad pdf/);

    await assert.rejects(extractWithLlamaParse(file, llamaOpts(llamaFetch([
        ['/parse/upload', () => ({ ok: false, status: 401, text: async () => 'key sk-llx-ABCDEFGHIJKLMNOPQRSTUVWXYZ012345' })],
    ]))), (e) => /authentication failed/.test(e.message) && !/ABCDEFGH/.test(e.message));

    await assert.rejects(extractWithLlamaParse(file, llamaOpts(llamaFetch([
        ['/parse/upload', () => json({ id: 'j3' })],
        ['/parse/j3', () => json({ job: { status: 'RUNNING' } })],
    ]))), /did not finish/);

    await assert.rejects(extractWithLlamaParse(file, { apiKey: '' }), /LLAMA_CLOUD_API_KEY is not configured/);
});
