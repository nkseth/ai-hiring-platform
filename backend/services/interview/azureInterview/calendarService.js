/**
 * Azure Calendar Service
 * Handles Microsoft Outlook Calendar and Teams meeting operations
 */

import { isAuthError, refreshAzureAccessToken } from './tokenService.js';

/**
 * Create Outlook calendar event
 * @param {String} accessToken - Azure access token
 * @param {Array<String>} participantEmails - Participant emails
 * @param {String} title - Event title
 * @param {String} description - Event description
 * @param {String} startTime - Start time (ISO string)
 * @param {String} endTime - End time (ISO string)
 * @param {String} timezone - Timezone
 * @returns {Promise<Object>} - Created event
 */
export async function createOutlookCalendarEvent(accessToken, participantEmails, title, description, startTime, endTime, timezone = 'UTC') {
  const graphEndpoint = 'https://graph.microsoft.com/v1.0/me/events';

  const eventPayload = {
    subject: title,
    body: {
      contentType: 'HTML',
      content: description || `Interview with participants`
    },
    start: {
      dateTime: startTime,
      timeZone: timezone
    },
    end: {
      dateTime: endTime,
      timeZone: timezone
    },
    attendees: participantEmails.map(email => ({
      emailAddress: {
        address: email,
        name: email
      },
      type: 'required'
    })),
    allowNewTimeProposals: true,
    isReminderOn: true,
    reminderMinutesBeforeStart: 15
  };

  const response = await fetch(graphEndpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(eventPayload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('[AZURE CALENDAR] Event creation error:', {
      status: response.status,
      errorCode: errorData.error?.code,
      errorMessage: errorData.error?.message
    });

    if (response.status === 403) {
      throw new Error('CALENDAR_PERMISSION_DENIED');
    }

    if (response.status === 401) {
      throw new Error('CALENDAR_TOKEN_EXPIRED');
    }

    const errorMessage = errorData.error?.message || response.statusText;
    throw new Error(`CALENDAR_API_ERROR: ${errorMessage}`);
  }

  const event = await response.json();

  return {
    id: event.id,
    webLink: event.webLink,
    subject: event.subject,
    startDateTime: event.start.dateTime,
    endDateTime: event.end.dateTime,
    organizer: event.organizer
  };
}

/**
 * Create Microsoft Teams meeting
 * @param {String} accessToken - Azure access token
 * @param {Array<String>} participantEmails - Participant emails
 * @param {String} title - Meeting title
 * @param {String} startTime - Start time (ISO string)
 * @param {String} endTime - End time (ISO string)
 * @param {String} timezone - Timezone
 * @returns {Promise<Object>} - Created meeting
 */
export async function createTeamsMeeting(accessToken, participantEmails, title, startTime, endTime, timezone = 'UTC') {
  const graphEndpoint = 'https://graph.microsoft.com/v1.0/me/onlineMeetings';

  console.log('[AZURE TEAMS] Creating Teams meeting:', {
    startDateTime: startTime,
    endDateTime: endTime,
    subject: title,
    participants: participantEmails.length
  });

  // Keep payload minimal - participants are optional for creating a join URL
  const meetingPayload = {
    startDateTime: startTime,
    endDateTime: endTime,
    subject: title
  };

  const response = await fetch(graphEndpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(meetingPayload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));

    console.error('[AZURE TEAMS] Meeting creation error:', {
      status: response.status,
      errorCode: errorData.error?.code,
      errorMessage: errorData.error?.message
    });

    if (response.status === 403) {
      throw new Error('TEAMS_PERMISSION_DENIED');
    }

    if (response.status === 401) {
      throw new Error('TEAMS_TOKEN_EXPIRED');
    }

    if (response.status === 404) {
      throw new Error('TEAMS_SERVICE_NOT_AVAILABLE');
    }

    if (errorData.error?.code === 'ServiceNotProvisioned') {
      throw new Error('TEAMS_NOT_PROVISIONED');
    }

    const errorMessage = errorData.error?.message || response.statusText;
    const errorCode = errorData.error?.code;
    throw new Error(`TEAMS_API_ERROR: ${errorCode ? errorCode + ' - ' : ''}${errorMessage}`);
  }

  const meeting = await response.json();

  return {
    id: meeting.id,
    joinUrl: meeting.joinWebUrl,
    subject: meeting.subject,
    startDateTime: meeting.startDateTime,
    endDateTime: meeting.endDateTime,
    organizer: meeting.participants?.organizer,
  };
}

/**
 * Update Azure calendar event
 * @param {String} accessToken - Azure access token
 * @param {String} eventId - Event ID
 * @param {String} newTitle - New title
 * @param {String} newDescription - New description
 * @param {Array<String>} newAttendees - New attendees
 * @param {String} newStartTime - New start time
 * @param {String} newEndTime - New end time
 * @param {String} timezone - Timezone
 * @returns {Promise<Object>} - Updated event
 */
export async function updateAzureCalendarEvent(accessToken, eventId, newTitle, newDescription = null, newAttendees = null, newStartTime = null, newEndTime = null, timezone = 'UTC') {
  try {
    // Prepare update payload
    const updatePayload = {
      subject: newTitle
    };

    if (newDescription) {
      updatePayload.body = {
        contentType: 'HTML',
        content: newDescription
      };
    }

    if (newStartTime) {
      updatePayload.start = {
        dateTime: newStartTime,
        timeZone: timezone
      };
    }

    if (newEndTime) {
      updatePayload.end = {
        dateTime: newEndTime,
        timeZone: timezone
      };
    }

    if (newAttendees) {
      updatePayload.attendees = newAttendees.map(email => ({
        emailAddress: {
          address: email,
          name: email
        },
        type: 'required'
      }));
    }

    const response = await fetch(`https://graph.microsoft.com/v1.0/me/events/${eventId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updatePayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to update calendar event: ${response.status} - ${errorText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('[AZURE CALENDAR] Error updating event:', error);
    throw error;
  }
}

/**
 * Update Azure calendar event name only (legacy compatibility)
 * @param {String} accessToken - Azure access token
 * @param {String} eventId - Event ID
 * @param {String} newTitle - New title
 * @returns {Promise<void>}
 */
export async function updateAzureCalendarEventName(accessToken, eventId, newTitle) {
  try {
    await updateAzureCalendarEvent(accessToken, eventId, newTitle);
  } catch (error) {
    console.error('[AZURE CALENDAR] Error updating event name:', error);
    // Don't throw - this is not critical
  }
}

/**
 * Get Azure calendar events
 * @param {String} accessToken - Azure access token
 * @param {Number} days - Number of days to fetch
 * @param {String} searchQuery - Search query
 * @returns {Promise<Array>} - Calendar events
 */
export async function getAzureCalendarEvents(accessToken, days, searchQuery = "interview block") {
  try {
    const timeMin = new Date();
    const timeMax = new Date();
    timeMax.setDate(timeMax.getDate() + days);

    const startTime = timeMin.toISOString();
    const endTime = timeMax.toISOString();

    let url = `https://graph.microsoft.com/v1.0/me/events`;
    let queryParams = new URLSearchParams({
      '$filter': `start/dateTime ge '${startTime}' and end/dateTime le '${endTime}'`,
      '$select': 'id,subject,start,end,bodyPreview,attendees,onlineMeeting',
      '$orderby': 'start/dateTime',
      '$top': '50'
    });

    const response = await fetch(`${url}?${queryParams.toString()}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;

      try {
        errorData = JSON.parse(errorText);
      } catch (e) {
        errorData = { error: { code: 'UNKNOWN_ERROR', message: errorText } };
      }

      console.error('[AZURE CALENDAR] API error:', {
        status: response.status,
        statusText: response.statusText,
        errorCode: errorData?.error?.code
      });

      if (response.status === 401) {
        throw new Error('TOKEN_EXPIRED');
      }

      if (response.status === 403) {
        throw new Error('INSUFFICIENT_PERMISSIONS');
      }

      const errorMessage = errorData?.error?.message || response.statusText;
      throw new Error(`CALENDAR_API_ERROR: ${errorMessage}`);
    }

    const data = await response.json();
    const allEvents = data.value || [];

    // Filter events containing the search query in the subject (case-insensitive)
    const filteredEvents = allEvents.filter(event =>
      event.subject && event.subject.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return filteredEvents;
  } catch (error) {
    console.error('[AZURE CALENDAR] Error fetching events:', error);
    throw error;
  }
}

/**
 * Create Teams meeting or calendar event with retry logic
 * @param {PrismaClient} prisma - Database client
 * @param {Object} azureAccount - Azure OAuth account
 * @param {String} accessToken - Initial access token
 * @param {Object} params - Meeting parameters
 * @returns {Promise<Object>} - Meeting result with teamsMeeting, calendarEvent, meetLink
 */
export async function createMeetingWithRetry(prisma, azureAccount, accessToken, {
  participantEmails,
  title,
  description,
  startTime,
  endTime,
  timezone
}) {
  let teamsMeeting = null;
  let calendarEvent = null;
  let meetLink = null;

  // Try to create Teams meeting first
  try {
    teamsMeeting = await createTeamsMeeting(accessToken, participantEmails, title, startTime, endTime, timezone);
    meetLink = teamsMeeting.joinUrl;
    console.log('[AZURE MEETING] Teams meeting created successfully');
  } catch (meetingError) {
    console.error('[AZURE MEETING] Teams creation failed (first attempt):', meetingError);

    // If auth issue, refresh token and retry once
    if (isAuthError(meetingError)) {
      let refreshedToken;
      try {
        refreshedToken = await refreshAzureAccessToken(prisma, azureAccount);
        teamsMeeting = await createTeamsMeeting(refreshedToken, participantEmails, title, startTime, endTime, timezone);
        meetLink = teamsMeeting.joinUrl;
        console.log('[AZURE MEETING] Teams meeting created after token refresh');
      } catch (retryErr) {
        console.error('[AZURE MEETING] Teams creation failed after refresh:', retryErr);
        // Fallback to calendar
        try {
          let calToken = refreshedToken || accessToken;
          try {
            calendarEvent = await createOutlookCalendarEvent(calToken, participantEmails, title, description, startTime, endTime, timezone);
          } catch (calErrFirst) {
            if (isAuthError(calErrFirst)) {
              calToken = await refreshAzureAccessToken(prisma, azureAccount);
              calendarEvent = await createOutlookCalendarEvent(calToken, participantEmails, title, description, startTime, endTime, timezone);
            } else {
              throw calErrFirst;
            }
          }
          meetLink = calendarEvent.webLink;
          console.log('[AZURE MEETING] Calendar event created as fallback');
        } catch (calendarError) {
          throw new Error(`Both Teams and Calendar creation failed: Teams: ${retryErr.message}, Calendar: ${calendarError.message}`);
        }
      }
    } else {
      // Non-auth error, try calendar fallback
      try {
        calendarEvent = await createOutlookCalendarEvent(accessToken, participantEmails, title, description, startTime, endTime, timezone);
        meetLink = calendarEvent.webLink;
        console.log('[AZURE MEETING] Calendar event created as fallback');
      } catch (calendarError) {
        throw new Error(`Both Teams and Calendar creation failed: Teams: ${meetingError.message}, Calendar: ${calendarError.message}`);
      }
    }
  }

  return { teamsMeeting, calendarEvent, meetLink };
}
