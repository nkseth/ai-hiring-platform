// Email Notification Service for Call Failures
// Placeholder service - email functionality temporarily disabled

import { generateFeedbackSummary } from '../utils/feedbackMessages.js';

/**
 * Send email notification for call failure
 * @param {Object} options - Email options
 * @param {string} options.candidateEmail - Candidate's email address
 * @param {string} options.candidateName - Candidate's name
 * @param {string} options.jobTitle - Job title
 * @param {string} options.companyName - Company name
 * @param {string} options.scenario - Call failure scenario
 * @param {Object} options.callData - Call data for context
 * @param {string} options.customMessage - Custom message if available
 * @returns {Promise<Object>} - Email sending result
 */
export async function sendCallFailureNotification({
    candidateEmail,
    candidateName,
    jobTitle,
    companyName,
    scenario,
    callData,
    customMessage
}) {
    try {
        console.log(`[EMAIL NOTIFICATION] Sending failure notification for scenario: ${scenario}`);
        
        // Generate appropriate feedback message using the same service as the frontend
        const feedbackData = generateFeedbackSummary('SCREENING', scenario, {
            score: 0,
            nextSteps: 'We apologize for the technical issues. Our team will review the situation and follow up appropriately.'
        });

        // Use custom message if provided, otherwise use generated feedback
        const mainMessage = customMessage || feedbackData.summary || 'We encountered technical difficulties during your screening call.';

        // Create email subject based on scenario
        const subject = getEmailSubjectForScenario(scenario, jobTitle, companyName);
        
        // Generate email content
        const emailContent = generateEmailContent({
            candidateName,
            jobTitle,
            companyName,
            scenario,
            mainMessage,
            callData
        });

        // Email functionality temporarily disabled
        console.log(`[EMAIL NOTIFICATION] 📧 Email notification prepared for ${candidateEmail}`);
        console.log(`[EMAIL NOTIFICATION] Subject: ${subject}`);
        console.log(`[EMAIL NOTIFICATION] Scenario: ${scenario}`);
        console.log(`[EMAIL NOTIFICATION] ⚠️ Email sending is currently disabled`);
        
        return {
            success: true,
            messageId: `disabled-${Date.now()}`,
            scenario,
            recipient: candidateEmail,
            disabled: true,
            message: 'Email functionality is temporarily disabled'
        };

    } catch (error) {
        console.error(`[EMAIL NOTIFICATION ERROR] Failed to send email:`, error);
        return {
            success: false,
            error: error.message,
            scenario,
            recipient: candidateEmail
        };
    }
}

/**
 * Generate email subject based on scenario
 * @param {string} scenario - Call failure scenario
 * @param {string} jobTitle - Job title
 * @param {string} companyName - Company name
 * @returns {string} - Email subject
 */
function getEmailSubjectForScenario(scenario, jobTitle, companyName) {
    const baseSubject = `${jobTitle} Application at ${companyName}`;
    
    switch (scenario) {
        case 'TECHNICAL_FAILURE':
            return `Technical Issue - ${baseSubject}`;
        case 'SHORT_CALL':
            return `Call Update - ${baseSubject}`;
        case 'POOR_AUDIO_QUALITY':
            return `Call Quality Issue - ${baseSubject}`;
        case 'DISCONNECTED_CALL':
            return `Call Disconnection - ${baseSubject}`;
        case 'NO_RESPONSE':
            return `Call Follow-up - ${baseSubject}`;
        case 'SYSTEM_ERROR':
            return `System Issue - ${baseSubject}`;
        case 'RESCHEDULED':
            return `Call Rescheduled - ${baseSubject}`;
        default:
            return `Call Update - ${baseSubject}`;
    }
}

/**
 * Generate email content (HTML and text versions)
 * @param {Object} options - Content options
 * @returns {Object} - Email content with html and text versions
 */
function generateEmailContent({
    candidateName,
    jobTitle,
    companyName,
    scenario,
    mainMessage,
    callData
}) {
    const firstName = candidateName.split(' ')[0];
    
    // Generate HTML content
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Call Update - ${jobTitle}</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #f8f9fa; padding: 20px; border-radius: 8px 8px 0 0; }
            .content { background-color: #ffffff; padding: 30px; border: 1px solid #e9ecef; }
            .footer { background-color: #f8f9fa; padding: 20px; border-radius: 0 0 8px 8px; font-size: 14px; color: #6c757d; }
            .logo { font-size: 24px; font-weight: bold; color: #007bff; margin-bottom: 10px; }
            .message-box { background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin: 20px 0; }
            .next-steps { background-color: #e3f2fd; padding: 15px; border-radius: 6px; margin: 20px 0; }
            .call-details { font-size: 14px; color: #6c757d; margin-top: 20px; }
            .highlight { color: #007bff; font-weight: 600; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">HireFlow</div>
                <h2 style="margin: 0; color: #333;">Call Update for ${jobTitle}</h2>
            </div>
            
            <div class="content">
                <p>Dear ${firstName},</p>
                
                <p>Thank you for your interest in the <span class="highlight">${jobTitle}</span> position at <span class="highlight">${companyName}</span>.</p>
                
                <div class="message-box">
                    <p><strong>Call Status Update:</strong></p>
                    <p>${mainMessage}</p>
                </div>
                
                ${getScenarioSpecificContent(scenario, callData)}
                
                <div class="next-steps">
                    <p><strong>Next Steps:</strong></p>
                    <p>Our team will review your application and the call details. We will reach out to you directly if any additional steps are needed for your application process.</p>
                </div>
                
                <p>If you have any questions or concerns, please don't hesitate to reach out to us.</p>
                
                <p>Best regards,<br>
                The ${companyName} Hiring Team</p>
                
                <div class="call-details">
                    <p><em>Call Reference: ${callData?.callId || 'N/A'}</em></p>
                    <p><em>Date: ${new Date().toLocaleDateString()}</em></p>
                </div>
            </div>
            
            <div class="footer">
                <p>This is an automated message from the HireFlow screening platform. Please do not reply to this email.</p>
                <p>If you need assistance, please contact the hiring team directly.</p>
            </div>
        </div>
    </body>
    </html>
    `;
    
    // Generate text content
    const text = `
Dear ${firstName},

Thank you for your interest in the ${jobTitle} position at ${companyName}.

Call Status Update:
${mainMessage}

${getScenarioSpecificTextContent(scenario, callData)}

Next Steps:
Our team will review your application and the call details. We will reach out to you directly if any additional steps are needed for your application process.

If you have any questions or concerns, please don't hesitate to reach out to us.

Best regards,
The ${companyName} Hiring Team

Call Reference: ${callData?.callId || 'N/A'}
Date: ${new Date().toLocaleDateString()}

---
This is an automated message from the HireFlow screening platform. Please do not reply to this email.
If you need assistance, please contact the hiring team directly.
    `.trim();
    
    return { html, text };
}

/**
 * Get scenario-specific HTML content
 * @param {string} scenario - Call failure scenario
 * @param {Object} callData - Call data
 * @returns {string} - HTML content
 */
function getScenarioSpecificContent(scenario, callData) {
    switch (scenario) {
        case 'TECHNICAL_FAILURE':
            return `
                <p>We experienced technical difficulties during your screening call. This was due to system issues on our end and does not reflect on your candidacy.</p>
            `;
        
        case 'SHORT_CALL':
            return `
                <p>Your screening call was shorter than expected due to technical issues. We want to ensure you have a fair opportunity to showcase your qualifications.</p>
            `;
        
        case 'POOR_AUDIO_QUALITY':
            return `
                <p>We encountered audio quality issues during your screening call that may have affected the conversation quality.</p>
            `;
        
        case 'DISCONNECTED_CALL':
            return `
                <p>Your screening call was unexpectedly disconnected. We apologize for any inconvenience this may have caused.</p>
            `;
        
        case 'NO_RESPONSE':
            return `
                <p>We were unable to connect with you during the scheduled screening call time.</p>
            `;
        
        case 'SYSTEM_ERROR':
            return `
                <p>A system error occurred during your screening call processing. Our technical team has been notified and is working to resolve the issue.</p>
            `;
        
        case 'RESCHEDULED':
            return `
                <p>Your screening call has been rescheduled. You should receive a new invitation with the updated details shortly.</p>
            `;
        
        default:
            return `
                <p>We encountered an issue during your screening call and want to ensure your application receives proper consideration.</p>
            `;
    }
}

/**
 * Get scenario-specific text content
 * @param {string} scenario - Call failure scenario
 * @param {Object} callData - Call data
 * @returns {string} - Text content
 */
function getScenarioSpecificTextContent(scenario, callData) {
    switch (scenario) {
        case 'TECHNICAL_FAILURE':
            return 'We experienced technical difficulties during your screening call. This was due to system issues on our end and does not reflect on your candidacy.';
        
        case 'SHORT_CALL':
            return 'Your screening call was shorter than expected due to technical issues. We want to ensure you have a fair opportunity to showcase your qualifications.';
        
        case 'POOR_AUDIO_QUALITY':
            return 'We encountered audio quality issues during your screening call that may have affected the conversation quality.';
        
        case 'DISCONNECTED_CALL':
            return 'Your screening call was unexpectedly disconnected. We apologize for any inconvenience this may have caused.';
        
        case 'NO_RESPONSE':
            return 'We were unable to connect with you during the scheduled screening call time.';
        
        case 'SYSTEM_ERROR':
            return 'A system error occurred during your screening call processing. Our technical team has been notified and is working to resolve the issue.';
        
        case 'RESCHEDULED':
            return 'Your screening call has been rescheduled. You should receive a new invitation with the updated details shortly.';
        
        default:
            return 'We encountered an issue during your screening call and want to ensure your application receives proper consideration.';
    }
}

/**
 * Send bulk email notifications for multiple candidates
 * @param {Array} notifications - Array of notification objects
 * @returns {Promise<Array>} - Array of sending results
 */
export async function sendBulkCallFailureNotifications(notifications) {
    console.log(`[EMAIL NOTIFICATION] Sending ${notifications.length} bulk notifications`);
    
    const results = [];
    
    // Email functionality temporarily disabled - just log the notifications
    for (const notification of notifications) {
        try {
            const result = await sendCallFailureNotification(notification);
            results.push(result);
        } catch (error) {
            console.error(`[EMAIL NOTIFICATION ERROR] Failed to prepare notification:`, error);
            results.push({
                success: false,
                error: error.message,
                recipient: notification.candidateEmail,
                disabled: true
            });
        }
    }
    
    const successCount = results.filter(r => r.success).length;
    console.log(`[EMAIL NOTIFICATION] Bulk sending complete: ${successCount}/${notifications.length} successful`);
    
    return results;
}

export default {
    sendCallFailureNotification,
    sendBulkCallFailureNotifications
};