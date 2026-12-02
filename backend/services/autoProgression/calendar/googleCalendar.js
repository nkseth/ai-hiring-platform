import { google } from "googleapis";

/**
 * Google Calendar Service
 * Handles all Google Calendar operations for interview scheduling
 */

/**
 * Create and configure Google OAuth2 client
 */
function createGoogleOAuthClient(oauthAccount) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URL
  );

  oauth2Client.setCredentials({
    access_token: oauthAccount.accessToken,
    refresh_token: oauthAccount.refreshToken,
    expiry_date: oauthAccount.tokenExpiresAt ? new Date(oauthAccount.tokenExpiresAt).getTime() : null
  });

  return oauth2Client;
}

/**
 * Setup automatic token refresh handler
 */
function setupTokenRefreshHandler(oauth2Client, prisma, oauthAccount) {
  oauth2Client.on("tokens", async (newTokens) => {
    try {
      const updateData = { updatedAt: new Date() };
      if (newTokens.access_token) updateData.accessToken = newTokens.access_token;
      if (newTokens.refresh_token) updateData.refreshToken = newTokens.refresh_token;
      if (newTokens.expiry_date) updateData.tokenExpiresAt = new Date(newTokens.expiry_date);
      
      await prisma.oauthAccount.update({
        where: { id: oauthAccount.id },
        data: updateData
      });
      
      console.log('[GOOGLE] Tokens auto-refreshed successfully');
    } catch (err) {
      console.error('[GOOGLE] Failed to update tokens:', err);
    }
  });
}

/**
 * Find available Google calendar interview slots
 * 
 * @param {Object} prisma - Prisma client
 * @param {Object} oauthAccount - OAuth account details
 * @param {number} interviewerId - Interviewer user ID
 * @param {number} duration - Interview duration in minutes
 * @returns {Promise<Object>} Available slot and calendar events
 */
export async function findGoogleAvailableSlot(prisma, oauthAccount, interviewerId, duration) {
  try {
    const oauth2Client = createGoogleOAuthClient(oauthAccount);
    setupTokenRefreshHandler(oauth2Client, prisma, oauthAccount);

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    // Search for interview blocks in next 30 days
    const timeMin = new Date();
    const timeMax = new Date();
    timeMax.setDate(timeMax.getDate() + 30);

    const response = await calendar.events.list({
      calendarId: "primary",
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      q: "interview block",
      singleEvents: true,
      orderBy: "startTime",
    });

    const events = response.data.items || [];
    
    // Filter available blocks (not already scheduled)
    const availableEvents = events.filter(event => 
      !event.summary?.toLowerCase().includes('scheduled') &&
      new Date(event.start.dateTime || event.start.date) > new Date()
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
        start: firstEvent.start.dateTime || firstEvent.start.date,
        end: firstEvent.end.dateTime || firstEvent.end.date,
        summary: firstEvent.summary,
        duration: eventDuration,
        meetLink: firstEvent.hangoutLink || firstEvent.conferenceData?.entryPoints?.find(ep => ep.entryPointType === "video")?.uri
      },
      calendarEvents: events
    };

  } catch (error) {
    console.error('[GOOGLE] Error fetching calendar slots:', error);
    throw new Error(`Failed to fetch Google calendar: ${error.message}`);
  }
}

/**
 * Update Google calendar event with interview details
 * 
 * @param {Object} oauthAccount - OAuth account details
 * @param {Object} params - Interview parameters
 * @param {Object} prisma - Prisma client (needed for token refresh persistence)
 * @returns {Promise<Object>} Updated event details
 */
export async function updateGoogleCalendarEvent(oauthAccount, params, prisma = null) {
  const { candidate, job, availableSlot } = params;

  try {
    const oauth2Client = createGoogleOAuthClient(oauthAccount);
    // Persist refreshed tokens back to DB (BUG-10 fix)
    if (prisma) {
      setupTokenRefreshHandler(oauth2Client, prisma, oauthAccount);
    }
    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    // Get existing event
    const existingEvent = await calendar.events.get({
      calendarId: "primary",
      eventId: availableSlot.eventId
    });

    const candidateName = `${candidate.firstName} ${candidate.lastName}`;
    const improvedTitle = `Interview - ${candidateName} for ${job.title}`;

    // Update event with candidate details
    const updatedEvent = await calendar.events.update({
      calendarId: "primary",
      eventId: availableSlot.eventId,
      resource: {
        ...existingEvent.data,
        summary: `${improvedTitle} (Scheduled)`,
        description: `Automated interview scheduled for ${candidateName} via hireflow.example.com`,
        attendees: [
          ...(existingEvent.data.attendees || []),
          { email: candidate.email, responseStatus: "needsAction" }
        ]
      },
      sendUpdates: "all"
    });

    const meetLink = updatedEvent.data.hangoutLink ||
      updatedEvent.data.conferenceData?.entryPoints?.find(ep => ep.entryPointType === "video")?.uri;

    return {
      updatedEvent: updatedEvent.data,
      meetLink,
      candidateName
    };

  } catch (error) {
    console.error('[GOOGLE] Error updating calendar event:', error);
    throw error;
  }
}
