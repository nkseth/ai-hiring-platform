/**
 * Interview Helper Functions
 * Extracted from InterviewProcessingJob.js for use by interviewInterface.js
 */

import { UnrecoverableError } from 'bullmq';
import { generateAiResponseObject } from '../ai/aiService.js';
import { AIEnhancedInterviewReport } from './interviewReportSchema.js';
import getInterviewPrompt from './interviewPrompt.js';

/**
 * Pre-AI Transcript Validation
 * 
 * Validates that the transcript has enough content to warrant AI analysis.
 * Runs BEFORE sending to OpenAI to save API costs on empty/trivial transcripts.
 * 
 * Thresholds are intentionally lenient — let the AI make the final judgment.
 * 
 * @param {any} transcriptJsonData - Raw transcript data from Recall.ai
 * @returns {{ isValid: boolean, reason: string, length: number, wordCount: number }}
 */
export function validateTranscriptContent(transcriptJsonData) {
    const MIN_TRANSCRIPT_LENGTH = 100; // characters
    const MIN_WORD_COUNT = 15;         // words
    const MIN_ENTRIES = 2;             // transcript entries (at least 2 speakers/turns)
    
    // Handle null/undefined
    if (!transcriptJsonData) {
        return { isValid: false, reason: 'Transcript data is null or undefined', length: 0, wordCount: 0 };
    }
    
    // Handle empty array
    if (Array.isArray(transcriptJsonData) && transcriptJsonData.length === 0) {
        return { isValid: false, reason: 'Transcript is an empty array — no conversation data', length: 0, wordCount: 0 };
    }
    
    // Handle empty string
    if (typeof transcriptJsonData === 'string' && !transcriptJsonData.trim()) {
        return { isValid: false, reason: 'Transcript is an empty string', length: 0, wordCount: 0 };
    }
    
    // Count entries
    if (Array.isArray(transcriptJsonData) && transcriptJsonData.length < MIN_ENTRIES) {
        return { 
            isValid: false, 
            reason: `Transcript has only ${transcriptJsonData.length} entries (minimum: ${MIN_ENTRIES}) — not enough conversation data`,
            length: JSON.stringify(transcriptJsonData).length,
            wordCount: 0
        };
    }
    
    // Extract text content for length/word checks
    let textContent = '';
    if (Array.isArray(transcriptJsonData)) {
        textContent = transcriptJsonData.map(entry => {
            if (entry?.words && Array.isArray(entry.words)) {
                return entry.words.map(w => w.text || '').join(' ');
            }
            return entry?.text || entry?.content || entry?.message || 
                   (typeof entry === 'string' ? entry : '');
        }).join(' ');
    } else if (typeof transcriptJsonData === 'string') {
        textContent = transcriptJsonData;
    } else if (transcriptJsonData?.text) {
        textContent = transcriptJsonData.text;
    }
    
    const trimmedText = textContent.trim();
    const charLength = trimmedText.length;
    const wordCount = trimmedText.split(/\s+/).filter(Boolean).length;
    
    if (charLength < MIN_TRANSCRIPT_LENGTH) {
        return { 
            isValid: false, 
            reason: `Transcript too short: ${charLength} characters (minimum: ${MIN_TRANSCRIPT_LENGTH}). Likely an empty or aborted meeting.`,
            length: charLength,
            wordCount
        };
    }
    
    if (wordCount < MIN_WORD_COUNT) {
        return { 
            isValid: false, 
            reason: `Transcript has too few words: ${wordCount} (minimum: ${MIN_WORD_COUNT}). Not enough conversation for analysis.`,
            length: charLength,
            wordCount
        };
    }
    
    console.log(`[INTERVIEW VALIDATION] ✅ Transcript passed pre-AI validation: ${charLength} chars, ${wordCount} words, ${Array.isArray(transcriptJsonData) ? transcriptJsonData.length : 1} entries`);
    return { isValid: true, reason: null, length: charLength, wordCount };
}

/**
 * Fetch transcript metadata from recall.ai API
 */
export async function fetchTranscriptMetadata(webhookData) {
    // Check if transcript ID is available in webhook data
    if (!webhookData?.data?.transcript?.id) {
        throw new UnrecoverableError("No transcript ID found in webhook data");
    }

    try {
        const endpoint = `https://${process.env.RECALL_AI_REGION || 'us-east-1.recall.ai'}/api/${process.env.RECALL_VERSION || 'v1'}/transcript/${webhookData.data.transcript.id}/`;

        const transcriptResponse = await fetch(endpoint, {
            method: 'GET',
            headers: {
                'Authorization': `Token ${process.env.RECALL_AI_KEY}`,
                'Content-Type': 'application/json',
            },
        });

        if (!transcriptResponse.ok) {
            const errorText = await transcriptResponse.text();
            throw new Error(`HTTP ${transcriptResponse.status}: ${errorText}`);
        }

        const transcriptData = await transcriptResponse.json();
        
        if (!transcriptData?.data?.download_url) {
            throw new UnrecoverableError("No download URL found in transcript metadata");
        }

        return transcriptData;

    } catch (error) {
        if (error instanceof UnrecoverableError) {
            throw error;
        }
        throw new Error(`Failed to fetch transcript metadata: ${error.message}`);
    }
}

/**
 * Download transcript data from the provided URL
 */
export async function downloadTranscriptData(transcriptData) {
    try {
        const downloadUrl = transcriptData.data.download_url;
        console.log("Downloading transcript from URL:", downloadUrl);
        
        const transcriptResponse = await fetch(downloadUrl);
        
        if (!transcriptResponse.ok) {
            throw new Error(`Failed to download transcript: HTTP ${transcriptResponse.status}`);
        }

        const transcriptJsonData = await transcriptResponse.json();
        
        if (!transcriptJsonData) {
            throw new UnrecoverableError("Downloaded transcript data is empty or invalid");
        }

        return transcriptJsonData;

    } catch (error) {
        if (error instanceof UnrecoverableError) {
            throw error;
        }
        throw new Error(`Failed to download transcript data: ${error.message}`);
    }
}

/**
 * Perform AI analysis on interview transcript data
 */
export async function performInterviewAIAnalysis(transcriptJsonData, metadata, jobLanguage = 'English', jobDetails = null) {
    try {
        // Convert transcript data to readable format
        let readableTranscript = '';
        let detectedFormat = 'unknown';
        
        if (Array.isArray(transcriptJsonData)) {
            // Check if it's the new format with participants and words
            if (transcriptJsonData.length > 0 && transcriptJsonData[0].participant && transcriptJsonData[0].words) {
                detectedFormat = 'recall-participant-words';
                // New format: participants with words array
                readableTranscript = transcriptJsonData
                    .map(participantData => {
                        const participantName = participantData.participant.name || `Participant ${participantData.participant.id}`;
                        const isHost = participantData.participant.is_host;
                        const role = isHost ? '(Host)' : '(Candidate)';
                        
                        // Combine all words for this participant
                        const participantText = (participantData.words || [])
                            .map(word => word.text || '')
                            .join(' ')
                            .trim();
                        
                        if (!participantText) return null; // Skip empty entries
                        return `${participantName} ${role}: ${participantText}`;
                    })
                    .filter(Boolean)
                    .join('\n');
            } else if (transcriptJsonData.length > 0 && transcriptJsonData[0].speaker && transcriptJsonData[0].text) {
                detectedFormat = 'recall-speaker-text';
                // Old format: entries with speaker and text fields
                readableTranscript = transcriptJsonData
                    .filter(entry => entry.speaker && entry.text)
                    .map(entry => `${entry.speaker}: ${entry.text}`)
                    .join('\n');
            } else {
                detectedFormat = 'generic-array';
                // Generic array format - try to extract any text content
                readableTranscript = transcriptJsonData
                    .map(entry => {
                        if (typeof entry === 'string') return entry;
                        if (entry.text) return entry.text;
                        if (entry.content) return entry.content;
                        if (entry.message) return entry.message;
                        // Last resort: stringify, but warn
                        console.warn(`[INTERVIEW AI] Unknown transcript entry format: ${JSON.stringify(entry).substring(0, 100)}`);
                        return JSON.stringify(entry);
                    })
                    .filter(text => text && text.trim())
                    .join('\n');
            }
        } else if (typeof transcriptJsonData === 'string') {
            detectedFormat = 'raw-string';
            readableTranscript = transcriptJsonData;
        } else if (transcriptJsonData?.text) {
            detectedFormat = 'object-with-text';
            readableTranscript = transcriptJsonData.text;
        } else {
            throw new Error(`Unable to parse transcript data into readable format. Received type: ${typeof transcriptJsonData}, keys: ${transcriptJsonData ? Object.keys(transcriptJsonData).join(', ') : 'N/A'}`);
        }

        if (!readableTranscript.trim()) {
            throw new Error(`Transcript data is empty after parsing (detected format: ${detectedFormat})`);
        }
        
        const wordCount = readableTranscript.trim().split(/\s+/).filter(Boolean).length;
        console.log(`[INTERVIEW AI] Transcript parsed — format: ${detectedFormat}, length: ${readableTranscript.length} chars, words: ${wordCount}`);

        // Generate AI analysis using extracted prompt with job details support
        const generatedObject = await generateAiResponseObject({
            system: getInterviewPrompt(jobLanguage, jobDetails),
            content: readableTranscript,
            schema: AIEnhancedInterviewReport
        });

        console.log(`[INTERVIEW AI] ✅ Analysis completed for levelAttemptId: ${metadata.levelAttemptId}`);
        
        return {
            id: `interview-analysis-${metadata.levelAttemptId}-${Date.now()}`,
            analysis: generatedObject,
            metadata: {
                ...metadata,
                analysisCompletedAt: new Date().toISOString(),
                transcriptLength: readableTranscript.length
            }
        };

    } catch (error) {
        console.error(`[INTERVIEW AI] ❌ Analysis failed:`, error.message);
        throw new Error(`Interview AI analysis failed: ${error.message}`);
    }
}