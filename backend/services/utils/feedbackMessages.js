/**
 * Client-Facing Feedback Messages
 * User-friendly messages explaining what happened during attempts
 */

/**
 * Generate professional feedback summaries for different scenarios
 */
export const FeedbackMessages = {
    // Screening Messages
    SCREENING: {
        SUCCESS: "The telephonic screening has been completed successfully. The conversation was analyzed and evaluated for role compatibility.",
        DISINTERESTED: "Based on the conversation, there appears to be limited interest in continuing with this position at this time.",
        RESCHEDULED: "The screening call has been rescheduled as requested.",
        CANCELLED: "The scheduled screening call has been cancelled.",
        NO_SHOW: "The scheduled screening call was missed. Please contact the team if rescheduling is needed.",
        TECHNICAL_ISSUES: "Technical difficulties occurred during the screening. The team will arrange a reschedule.",
        PROCESSING_ERROR: "There was an issue processing the screening. The team has been notified and will follow up shortly.",
        INSUFFICIENT_CREDITS: "Unable to process the screening due to insufficient credits in your account. Please add credits to continue processing candidates.",
        
        // Enhanced scenarios for call quality issues
        INCOMPLETE_ASSESSMENT: "The screening assessment could not be completed due to insufficient call duration. A new screening call has been scheduled to complete the assessment process.",
        INCOMPLETE_WITH_RESCHEDULE: "The screening assessment could not be completed due to insufficient discussion. Since the candidate expressed interest, a new screening call has been scheduled.",
        INSUFFICIENT_DATA: "The screening call did not contain enough substantive conversation for a proper assessment. Manual review is required to determine appropriate next steps.",
        INSUFFICIENT_DATA_NO_INTEREST: "The screening call did not contain enough substantive conversation for a proper assessment. The candidate did not demonstrate sufficient interest to warrant a follow-up call.",
        CALL_DISCONNECTED: "The screening assessment could not be completed due to the call being disconnected or cut off unexpectedly. A new screening call has been scheduled to complete the assessment process.",
        CALL_DISCONNECTED_NO_RESCHEDULE: "The screening assessment could not be completed due to the call being disconnected. Manual review is required to determine next steps.",
        TECHNICAL_DIFFICULTIES: "The screening assessment could not be completed due to technical difficulties during the call. A new screening call has been rescheduled to complete the assessment process.",
        NO_CANDIDATE_RESPONSE: "The screening assessment could not be completed as no response was received from the candidate during the call. Manual review may be required to determine next steps.",
        QUALITY_ISSUES: "The screening assessment could not be completed due to call quality issues. A new screening call has been rescheduled to complete the assessment process.",
        INVALID_SCENARIO: "The screening could not be completed due to unexpected call conditions. The team will review and reach out with next steps.",
        CALL_FAILED: "The screening call could not be connected. The team will attempt to reschedule at a more convenient time."
    },

    // Assessment Messages  
    ASSESSMENT: {
        SUCCESS: "The skills assessment has been completed successfully. The responses were reviewed and technical abilities evaluated.",
        INSUFFICIENT_CREDITS: "Unable to process the assessment due to insufficient credits in your account. Please add credits to continue processing candidates.",
        INCOMPLETE: "The assessment appears to be incomplete. Please ensure all required questions have been answered.",
        TIME_EXCEEDED: "The assessment time limit was exceeded. Responses up to that point have been recorded and evaluated.",
        PROCESSING_ERROR: "There was an issue processing the assessment. The team has been notified and will follow up shortly.",
        SUBMISSION_FAILED: "The assessment submission could not be processed. Please try submitting again or contact support.",
        QUESTION_LOAD_ERROR: "Unable to load assessment questions. Please refresh the page or contact support if the issue persists."
    },

    // Interview Messages
    INTERVIEW: {
        SUCCESS: "The interview has been completed successfully. The conversation was analyzed and responses evaluated.",
        RESCHEDULED: "The interview has been rescheduled as requested.",
        CANCELLED: "The scheduled interview has been cancelled.",
        NO_SHOW: "The scheduled interview was missed. Please contact the team if rescheduling is needed.",
        TECHNICAL_ISSUES: "Technical difficulties occurred during the interview. The team will arrange a reschedule.",
        PROCESSING_ERROR: "There was an issue processing the interview. The team has been notified and will follow up shortly.",
        INSUFFICIENT_CREDITS: "Unable to process the interview due to insufficient credits in your account. Please add credits to continue processing candidates.",
        INSUFFICIENT_DATA: "The interview did not contain enough substantive conversation for a proper assessment. Please schedule a complete interview with the candidate to cover their experience, skills, and qualifications in detail.",
        RECORDING_FAILED: "The interview recording could not be captured. Please contact the team to arrange a new session.",
        TRANSCRIPT_UNAVAILABLE: "The interview transcript could not be generated. The team will review the recording manually.",
        CONNECTION_FAILED: "Unable to establish the interview connection. Please check your internet connection and try again."
    },

    // Sourcing Messages
    SOURCING: {
        SUCCESS: "The resume has been processed successfully. The information was extracted and candidate profile updated.",
        INSUFFICIENT_CREDITS: "Unable to process the resume due to insufficient credits in your account. Please add credits to continue processing candidates.",
        PROCESSING_ERROR: "There was an issue processing the resume. The team has been notified and will follow up shortly.",
        FILE_NOT_FOUND: "The resume file could not be accessed. Please ensure the file was uploaded correctly.",
        PARSING_ERROR: "The resume format could not be processed. Please try uploading a different format.",
        
        // Validation Error Messages
        VALIDATION_ERROR: "There was a validation issue with the submitted document.",
        MISSING_EMAIL: "No email address was found in the resume. Please ensure your resume includes a valid email address and resubmit.",
        DUPLICATE_EMAIL: "This email address is already associated with another candidate for this position. Please verify the email address or contact support if this is an error.",
        INVALID_DOCUMENT: "The uploaded document does not appear to be a resume. Please upload a proper resume containing your professional information, experience, and skills.",
        
        // File Processing Errors  
        FILE_ERROR: "There was an issue accessing or processing the uploaded file. Please try uploading the file again.",
        AI_PROCESSING_ERROR: "The resume content could not be analyzed properly. Please ensure your resume is in a clear, readable format and try again.",
        DATABASE_ERROR: "A technical issue occurred while saving your information. The team has been notified and will resolve this shortly."
    },

    // General Messages
    GENERAL: {
        SYSTEM_ERROR: "A technical issue occurred while processing the application. The team has been notified and will follow up.",
        CREDIT_ERROR: "There was a billing issue while processing the application. The team has been notified.",
        RETRY_SCHEDULED: "The process will be automatically retried. No action is required."
    }
};



/**
 * Intelligently determine the appropriate feedback scenario based on error context
 */
function determineErrorScenario(workflowType, scenario, additionalContext = {}) {
    // Check for insufficient credits error first (highest priority)
    if (additionalContext.errorType === 'UnrecoverableError' && 
        additionalContext.errorMessage && 
        additionalContext.errorMessage.toLowerCase().includes('insufficient credits')) {
        return 'INSUFFICIENT_CREDITS';
    }
    
    // If a specific errorType is provided, use that for more specific messaging
    if (additionalContext.errorType) {
        const errorType = additionalContext.errorType.toUpperCase();
        
        // Map specific error types to feedback scenarios
        const errorMapping = {
            'MISSING_EMAIL': 'MISSING_EMAIL',
            'DUPLICATE_EMAIL': 'DUPLICATE_EMAIL', 
            'INVALID_DOCUMENT': 'INVALID_DOCUMENT',
            'FILE_PROCESSING': 'FILE_ERROR',
            'AI_PARSING': 'AI_PROCESSING_ERROR',
            'DATABASE_OPERATION': 'DATABASE_ERROR'
        };
        
        return errorMapping[errorType] || scenario;
    }
    
    // Fallback to auto-detection based on error message content
    if (additionalContext.errorMessage) {
        const errorMsg = additionalContext.errorMessage.toLowerCase();
        
        if (errorMsg.includes('email') && errorMsg.includes('required')) {
            return 'MISSING_EMAIL';
        }
        if (errorMsg.includes('duplicate') && errorMsg.includes('email')) {
            return 'DUPLICATE_EMAIL';
        }
        if (errorMsg.includes('document') && errorMsg.includes('not') && errorMsg.includes('resume')) {
            return 'INVALID_DOCUMENT';
        }
        if (errorMsg.includes('file') || errorMsg.includes('attachment')) {
            return 'FILE_ERROR';
        }
        if (errorMsg.includes('parsing') || errorMsg.includes('ai')) {
            return 'AI_PROCESSING_ERROR';
        }
        if (errorMsg.includes('database') || errorMsg.includes('prisma')) {
            return 'DATABASE_ERROR';
        }
    }
    
    return scenario; // Return original scenario if no specific error detected
}

/**
 * Generate enhanced feedback summary with specific error details
 */
export function generateFeedbackSummary(workflowType, scenario, additionalContext = {}) {
    // Check if a custom message is provided in additionalContext
    if (additionalContext.message) {
        let customMessage = additionalContext.message;
        
        // Add context-specific information if needed
        if (additionalContext.score) {
            customMessage += ` Overall score: ${additionalContext.score}%.`;
        }
        
        if (additionalContext.nextSteps) {
            customMessage += ` ${additionalContext.nextSteps}`;
        }
        
        return customMessage;
    }
    
    // Determine the most appropriate scenario based on context
    const actualScenario = determineErrorScenario(workflowType, scenario, additionalContext);
    
    const messages = FeedbackMessages[workflowType.toUpperCase()];
    
    if (!messages || !messages[actualScenario]) {
        return FeedbackMessages.GENERAL.SYSTEM_ERROR;
    }

    let message = messages[actualScenario];
    
    // Add scheduled date/time for scenarios that involve rescheduling
    const rescheduledScenarios = ['RESCHEDULED', 'INCOMPLETE_WITH_RESCHEDULE', 'CALL_DISCONNECTED', 'INCOMPLETE_ASSESSMENT', 'TECHNICAL_DIFFICULTIES', 'QUALITY_ISSUES'];
    if (rescheduledScenarios.includes(actualScenario) && additionalContext.scheduledAt) {
        const scheduledDate = new Date(additionalContext.scheduledAt);
        const timezone = additionalContext.timezone || 'UTC';
        const formattedDate = scheduledDate.toLocaleString('en-US', {
            timeZone: timezone,
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZoneName: 'short'
        });
        message += ` Scheduled for ${formattedDate}.`;
    }
    
    // Add specific context for certain error types
    if (actualScenario === 'DUPLICATE_EMAIL' && additionalContext.duplicateEmail) {
        message = `The email address '${additionalContext.duplicateEmail}' is already associated with another candidate for this position. Please verify the email address or contact support if this is an error.`;
    }
    
    // Add context-specific information if needed
    if (additionalContext.score) {
        message += ` Overall score: ${additionalContext.score}%.`;
    }
    
    if (additionalContext.nextSteps) {
        message += ` Next steps: ${additionalContext.nextSteps}`;
    }

    return message;
}

/**
 * Enhanced attempt feedback update with intelligent error detection
 */
export async function updateAttemptFeedback(prisma, attemptId, workflowType, scenario, additionalContext = {}) {
    try {
        // Generate appropriate feedback based on context
        const feedbackSummary = generateFeedbackSummary(workflowType, scenario, additionalContext);
        
        // Prepare update data
        const updateData = {
            summaryFeedback: feedbackSummary,
            feedbackVisibility: 'CANDIDATE' // Make it visible to candidate
        };
        
        // Add error metadata to rawData if this is an error scenario  
        if (scenario !== 'SUCCESS' && additionalContext.errorType) {
            const currentAttempt = await prisma.levelAttempt.findUnique({
                where: { id: attemptId },
                select: { rawData: true }
            });
            
            updateData.rawData = {
                ...currentAttempt?.rawData,
                errorContext: {
                    errorType: additionalContext.errorType,
                    errorMessage: additionalContext.errorMessage,
                    timestamp: new Date().toISOString(),
                    ...additionalContext
                }
            };
        }
        
        await prisma.levelAttempt.update({
            where: { id: attemptId },
            data: updateData
        });

        console.log(`[FEEDBACK] Updated attempt ${attemptId} with scenario: ${scenario}, context: ${JSON.stringify(additionalContext)}`);
        return feedbackSummary;
        
    } catch (error) {
        console.error(`[FEEDBACK] Failed to update attempt feedback for ${attemptId}:`, error);
        // Don't throw error to avoid breaking the main workflow
        return "Your submission has been received and is being processed.";
    }
}