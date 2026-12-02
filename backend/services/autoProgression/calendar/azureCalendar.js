/**
 * Azure Calendar Service
 * Handles all Microsoft Graph Calendar operations for interview scheduling
 */

/**
 * Check if Azure token needs refresh
 */
function shouldRefreshToken(tokenExpiresAt) {
  if (!tokenExpiresAt) return true;
  const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000);
  return tokenExpiresAt <= fiveMinutesFromNow;
}

/**
 * Refresh Azure OAuth token
 * 
 * @param {Object} prisma - Prisma client
 * @param {Object} oauthAccount - OAuth account details
 * @returns {Promise<string>} New access token
 */
export async function refreshAzureToken(prisma, oauthAccount) {
  try {
    const tokenUrl = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
    
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        client_id: process.env.AZURE_CLIENT_ID,
        client_secret: process.env.AZURE_CLIENT_SECRET,
        refresh_token: oauthAccount.refreshToken,
        grant_type: 'refresh_token',
        scope: 'offline_access User.Read Calendars.ReadWrite OnlineMeetings.ReadWrite'
      })
    });

    if (!response.ok) {
      throw new Error(`Token refresh failed: ${response.status}`);
    }

    const data = await response.json();
    
    // Update tokens in database (persist refresh_token if rotated by Azure AD)
    const updateData = {
      accessToken: data.access_token,
      tokenExpiresAt: new Date(Date.now() + (data.expires_in * 1000)),
      updatedAt: new Date()
    };
    if (data.refresh_token) {
      updateData.refreshToken = data.refresh_token;
    }
    await prisma.oauthAccount.update({
      where: { id: oauthAccount.id },
      data: updateData
    });

    console.log('[AZURE] Token refreshed successfully');
    return data.access_token;
  } catch (error) {
    console.error('[AZURE] Error refreshing token:', error);
    throw new Error('AZURE_RECONNECTION_REQUIRED');
  }
}

/**
 * Find available Azure calendar interview slots
 * 
 * @param {Object} prisma - Prisma client
 * @param {Object} oauthAccount - OAuth account details
 * @param {number} interviewerId - Interviewer user ID
 * @param {number} duration - Interview duration in minutes
 * @returns {Promise<Object>} Available slot and calendar events
 */
export async function findAzureAvailableSlot(prisma, oauthAccount, interviewerId, duration) {
  try {
    // Check if token needs refresh
    let accessToken = oauthAccount.accessToken;

    if (shouldRefreshToken(oauthAccount.tokenExpiresAt)) {
      console.log('[AZURE] Token expired, refreshing...');
      accessToken = await refreshAzureToken(prisma, oauthAccount);
    }

    // Search for interview blocks
    const timeMin = new Date();
    const timeMax = new Date();
    timeMax.setDate(timeMax.getDate() + 30);

    const url = `https://graph.microsoft.com/v1.0/me/events`;
    const queryParams = new URLSearchParams({
      '$filter': `start/dateTime ge '${timeMin.toISOString()}' and end/dateTime le '${timeMax.toISOString()}'`,
      '$select': 'id,subject,start,end,bodyPreview,onlineMeeting',
      '$orderby': 'start/dateTime',
      '$top': '100'
    });

    // Paginate through all events (Azure Graph returns max 100 per page)
    let events = [];
    let nextLink = `${url}?${queryParams}`;

    while (nextLink) {
      const response = await fetch(nextLink, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Azure API error: ${response.status}`);
      }

      const pageData = await response.json();
      events = events.concat(pageData.value || []);
      nextLink = pageData['@odata.nextLink'] || null;
    }

    // Filter for interview blocks
    const interviewBlocks = events.filter(event =>
      event.subject?.toLowerCase().includes('interview block')
    );

    // Filter available blocks
    const availableEvents = interviewBlocks.filter(event =>
      !event.subject?.toLowerCase().includes('scheduled') &&
      new Date(event.start.dateTime) > new Date()
    );

    if (availableEvents.length === 0) {
      return { availableSlot: null, calendarEvents: events };
    }

    // Get first available slot
    const firstEvent = availableEvents[0];
    const eventDuration = Math.round(
      (new Date(firstEvent.end.dateTime) - new Date(firstEvent.start.dateTime)) / (1000 * 60)
    );

    return {
      availableSlot: {
        eventId: firstEvent.id,
        start: firstEvent.start.dateTime,
        end: firstEvent.end.dateTime,
        summary: firstEvent.subject,
        duration: eventDuration,
        meetLink: firstEvent.onlineMeeting?.joinUrl || null
      },
      calendarEvents: events
    };

  } catch (error) {
    console.error('[AZURE] Error fetching calendar slots:', error);
    throw new Error(`Failed to fetch Azure calendar: ${error.message}`);
  }
}

/**
 * Update Azure calendar event with interview details
 * 
 * @param {Object} oauthAccount - OAuth account details
 * @param {Object} params - Interview parameters
 * @param {Object} prisma - Prisma client (needed for token refresh)
 * @returns {Promise<Object>} Updated event details
 */
export async function updateAzureCalendarEvent(oauthAccount, params, prisma = null) {
  const { candidate, job, availableSlot } = params;

  try {
    // Refresh token if expired (BUG-03 fix)
    let accessToken = oauthAccount.accessToken;
    if (prisma && shouldRefreshToken(oauthAccount.tokenExpiresAt)) {
      console.log('[AZURE] Token expired before event update, refreshing...');
      accessToken = await refreshAzureToken(prisma, oauthAccount);
    }
    const candidateName = `${candidate.firstName} ${candidate.lastName}`;
    const improvedTitle = `Interview - ${candidateName} for ${job.title}`;

    // Update Azure calendar event
    const updateUrl = `https://graph.microsoft.com/v1.0/me/events/${availableSlot.eventId}`;
    const updateResponse = await fetch(updateUrl, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        subject: `${improvedTitle} (Scheduled)`,
        body: {
          contentType: 'HTML',
          content: `Automated interview scheduled for ${candidateName} via hireflow.example.com`
        },
        attendees: [
          {
            emailAddress: {
              address: candidate.email,
              name: candidateName
            },
            type: 'required'
          }
        ]
      })
    });

    if (!updateResponse.ok) {
      throw new Error(`Failed to update Azure event: ${updateResponse.status}`);
    }

    const updatedEvent = await updateResponse.json();
    const meetLink = updatedEvent.onlineMeeting?.joinUrl || availableSlot.meetLink;

    return {
      updatedEvent,
      meetLink,
      candidateName
    };

  } catch (error) {
    console.error('[AZURE] Error updating calendar event:', error);
    throw error;
  }
}
