/**
 * Recall.ai Bot Service for creating and managing meeting bots
 */

/**
 * Creates a Recall.ai bot and invites it to a meeting (Google Meet, Zoom, Teams, etc.)
 *
 * @param {string} meetingUrl The meeting URL (e.g., Google Meet, Zoom, Teams link)
 * @param {object} [options={}] Optional bot configuration
 * @param {string} [options.bot_name] Bot display name
 * @param {object} [options.recording_config] Recording configuration
 * @param {object} [options.automatic_leave] Auto-leave settings
 * @param {object} [options.chat] Chat message settings
 * @param {string} [options.join_at] ISO datetime when bot should join
 * @param {string} [options.webhook_url] Webhook URL for bot completion notifications
 * @returns {Promise<object>} Bot creation response with bot_id, status, etc.
 */
export async function createAndInviteBot(meetingUrl, options = {}) {
  const endpoint = `https://${process.env.RECALL_AI_REGION || 'us-east-1.recall.ai'}/api/${process.env.RECALL_VERSION || 'v1'}/bot/`;
  
  // Construct the bot configuration payload
  const botConfig = {
    meeting_url: meetingUrl,
    // Merge provided options, ensuring join_at is only included if a value is provided
    ...options,
    // Add webhook URL if provided to a real-time endpoint
    ...(options.webhook_url && { 
      realtime_endpoints: [
        {
          type: 'webhook',
          url: options.webhook_url,
          events: [
            'participant_events.join',
            'participant_events.leave',
            'transcript.data'
          ]
        }
      ]
    }),
  };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${process.env.RECALL_AI_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(botConfig),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Recall AI bot creation failed:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData
      });
      throw new Error(`Failed to create bot: ${response.status} ${response.statusText} - ${errorData.detail || errorData.message || 'Unknown error'}`);
    }

    const botData = await response.json();
    console.log('Recall AI bot created successfully:', {
      bot_id: botData.id,
      meeting_url: botData.meeting_url,
      status: botData.status_changes?.[0]?.code || 'created',
      join_at: botData.join_at
    });

    return botData;
  } catch (error) {
    console.error('Error creating Recall AI bot:', error);
    throw error;
  }
}

/**
 * Get bot status and information
 *
 * @param {string} botId Bot ID returned from createAndInviteBot
 * @returns {Promise<object>} Bot status and information
 */
export async function getBotStatus(botId) {
  const endpoint = `https://${process.env.RECALL_AI_REGION || 'us-east-1.recall.ai'}/api/${process.env.RECALL_VERSION || 'v1'}/bot/${botId}/`;
  
  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Token ${process.env.RECALL_AI_KEY}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get bot status: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting bot status:', error);
    throw error;
  }
}

/**
 * Delete a bot (leave meeting and cleanup)
 *
 * @param {string} botId Bot ID to delete
 * @returns {Promise<boolean>} Success status
 */
export async function deleteBot(botId) {
  const endpoint = `https://${process.env.RECALL_AI_REGION || 'us-east-1.recall.ai'}/api/${process.env.RECALL_VERSION || 'v1'}/bot/${botId}/`;
  
  try {
    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        'Authorization': `Token ${process.env.RECALL_AI_KEY}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to delete bot: ${response.status} ${response.statusText}`);
    }

    console.log(`Bot ${botId} deleted successfully`);
    return true;
  } catch (error) {
    console.error('Error deleting bot:', error);
    throw error;
  }
}

/**
 * Enhanced bot creation for all interview types (manual, google, azure/teams)
 *
 * @param {string} meetingUrl Meeting URL (Google Meet, Teams, Zoom, or custom link)
 * @param {object} interviewDetails Interview metadata
 * @returns {Promise<object>} Bot creation response
 */
export async function createInterviewBot(meetingUrl, interviewDetails = {}) {
  // Calculate join time if scheduled interview (join 2 minutes before start)
  let joinAt = null;
  if (interviewDetails.scheduledDateTime) {
    const scheduledTime = new Date(interviewDetails.scheduledDateTime);
    const joinTime = new Date(scheduledTime.getTime() - 2 * 60 * 1000); // 2 minutes before
    
    // Only schedule join time if it's in the future
    if (joinTime > new Date()) {
      joinAt = joinTime.toISOString();
    }
  }
  const baseWebhookUrl = process.env.RECALL_WEBHOOK_URL
    || `${process.env.API_BASE_URL || 'https://hireflow.example.com'}/api/candidates/interview/webhook/recall`;
  // Append webhook secret as query param for authentication (Recall.ai doesn't support custom headers)
  const recallWebhookSecret = process.env.RECALL_WEBHOOK_SECRET;
  const webhookUrl = recallWebhookSecret
    ? `${baseWebhookUrl}?token=${encodeURIComponent(recallWebhookSecret)}`
    : baseWebhookUrl;
  const botConfig = {
    bot_name: `Interview Assistant`,
    // Schedule bot to join before meeting starts
    ...(joinAt && { join_at: joinAt }),
    // Recording configuration with webhook support
    recording_config: {
      // Enable transcript with proper provider configuration
      transcript: {
        provider: {
          // This configuration is better since meeting_captions is usually
          // the most reliable provider. You can remove `assembly_ai_async_chunked`
          // unless you have a specific reason to use it.
          meeting_captions: {}
        }
      },
      // Enable video and audio recording
      video_mixed_mp4: {},
      audio_mixed_mp3: {},
      participant_events: {},
      meeting_metadata: {},
      // Start recording immediately when bot joins
      start_recording_on: 'call_join',
      // Realtime endpoints should be outside of recording_config
      // and as a separate property on the bot object.
    },
    // Auto-leave configuration for interviews
    automatic_leave: {
      waiting_room_timeout: 600, // 10 minutes (max for Google Meet)
      noone_joined_timeout: 300, // 5 minutes if no one joins
      everyone_left_timeout: {
        timeout: 30,             // Leave 30 seconds after everyone exits
        activate_after: 60       // Start checking after 1 minute
      },
      silence_detection: {
        timeout: 900,            // 15 minutes of silence
        activate_after: 300      // Start checking after 5 minutes
      }
    },
    // Chat message when bot joins
    chat: {
      on_bot_join: {
        send_to: 'everyone',
        message: `🎥 Recording has started for the interview with ${interviewDetails.candidateName || 'the candidate'}. The session will be securely saved for future review.`,
        pin: false
      }
    },
    // Metadata for tracking
    metadata: {
      level_attempt_id: interviewDetails.levelAttemptId,
      interview_id: interviewDetails.levelAttemptId, // Legacy field for backward compatibility
      candidate_name: interviewDetails.candidateName,
      job_id: interviewDetails.jobId,
      job_title: interviewDetails.jobTitle,
      organization_id: interviewDetails.organizationId,
      interview_type: interviewDetails.interviewType || 'manual',
      timezone: interviewDetails.timezone || 'UTC',
      scheduled_datetime: interviewDetails.scheduledDateTime,
      duration_minutes: interviewDetails.duration,
      attemptId: interviewDetails.levelAttemptId,
      type: 'interview_recording'
    },
    // Add real-time endpoints at the top level of the bot config
    ...(webhookUrl && {
      realtime_endpoints: [
        {
          type: 'webhook',
          url: webhookUrl,
          events: [
            'transcript.data'
          ],
          metadata: {
            interview_id: interviewDetails.interviewId,
            candidate_name: interviewDetails.candidateName
          }
        }
      ]
    })
  };

  return await createAndInviteBot(meetingUrl, botConfig);
}
