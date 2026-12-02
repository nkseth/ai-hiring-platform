/**
 * Google Calendar Service
 * Handles Google Calendar client creation and event operations
 */

import { google } from "googleapis";

/**
 * Create authenticated Google calendar client
 * @param {PrismaClient} prisma - Database client
 * @param {Object} account - OAuth account
 * @returns {Object} - Google Calendar client
 * @throws {Error} - If authentication fails
 */
export function createGoogleCalendarClient(prisma, account) {
  try {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URL
    );

    if (!account?.accessToken || !account?.refreshToken) {
      throw new Error('Invalid OAuth account credentials');
    }

    oauth2Client.setCredentials({
      access_token: account.accessToken,
      refresh_token: account.refreshToken,
      expiry_date: account.tokenExpiresAt
        ? new Date(account.tokenExpiresAt).getTime()
        : null,
    });

    // Auto-refresh handler - only update provided fields
    oauth2Client.on("tokens", async (newTokens) => {
      try {
        const updateData = {
          updatedAt: new Date(),
        };

        if (newTokens.access_token) {
          updateData.accessToken = newTokens.access_token;
        }

        if (newTokens.refresh_token) {
          updateData.refreshToken = newTokens.refresh_token;
        }

        if (newTokens.expiry_date) {
          updateData.tokenExpiresAt = new Date(newTokens.expiry_date);
        }

        await prisma.oauthAccount.update({
          where: { id: account.id },
          data: updateData,
        });
        
        console.log(`[GOOGLE CALENDAR] Token refreshed for account ${account.id}`);
      } catch (updateError) {
        console.error('[GOOGLE CALENDAR] Failed to update refreshed tokens:', updateError);
      }
    });

    return google.calendar({ version: "v3", auth: oauth2Client });
  } catch (error) {
    console.error('[GOOGLE CALENDAR] Error creating calendar client:', error);
    throw error;
  }
}

/**
 * Update calendar event name
 * @param {Object} calendar - Google Calendar client
 * @param {String} eventId - Event ID
 * @param {String} newTitle - New event title
 * @returns {Promise<void>}
 */
export async function updateGoogleCalendarEvent(calendar, eventId, newTitle) {
  try {
    const event = await calendar.events.get({
      calendarId: "primary",
      eventId: eventId,
    });

    await calendar.events.update({
      calendarId: "primary",
      eventId: eventId,
      resource: {
        ...event.data,
        summary: newTitle,
      },
      sendUpdates: "all",
    });
    
    console.log(`[GOOGLE CALENDAR] Updated event ${eventId}`);
  } catch (error) {
    console.error('[GOOGLE CALENDAR] Error updating event:', error);
    // Don't throw - this is not critical
  }
}

/**
 * Execute calendar operation with timeout
 * @param {Function} operation - Calendar operation function
 * @param {Number} timeout - Timeout in milliseconds
 * @returns {Promise<any>} - Operation result
 */
export function executeCalendarOperation(operation, timeout = 30000) {
  return Promise.race([
    operation(),
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Calendar operation timeout')), timeout)
    )
  ]);
}

/**
 * Get existing calendar event
 * @param {Object} calendar - Google Calendar client
 * @param {String} eventId - Event ID
 * @returns {Promise<Object>} - Event data
 */
export async function getCalendarEvent(calendar, eventId) {
  return executeCalendarOperation(() =>
    calendar.events.get({
      calendarId: "primary",
      eventId: eventId,
    })
  );
}

/**
 * Create new calendar event with Google Meet
 * @param {Object} calendar - Google Calendar client
 * @param {Object} eventData - Event data
 * @returns {Promise<Object>} - Created event
 */
export async function createCalendarEvent(calendar, {
  title,
  description,
  startTime,
  endTime,
  timezone,
  attendees,
  organizationTimezone
}) {
  const event = {
    summary: title,
    description,
    start: {
      dateTime: startTime,
      timeZone: timezone || organizationTimezone,
    },
    end: {
      dateTime: endTime,
      timeZone: timezone || organizationTimezone,
    },
    attendees: attendees.map(email => ({ email, responseStatus: "needsAction" })),
    conferenceData: {
      createRequest: {
        requestId: `interview-${Date.now()}`,
        conferenceSolutionKey: {
          type: "hangoutsMeet",
        },
      },
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: "email", minutes: 24 * 60 },
        { method: "popup", minutes: 30 },
      ],
    },
  };

  return executeCalendarOperation(() =>
    calendar.events.insert({
      calendarId: "primary",
      resource: event,
      conferenceDataVersion: 1,
      sendUpdates: "all",
    })
  );
}

/**
 * Update existing calendar event
 * @param {Object} calendar - Google Calendar client
 * @param {String} eventId - Event ID
 * @param {Object} eventData - Event data
 * @returns {Promise<Object>} - Updated event
 */
export async function updateCalendarEvent(calendar, eventId, {
  title,
  description,
  startTime,
  endTime,
  timezone,
  attendees,
  organizationTimezone,
  existingEvent
}) {
  const updatedEventResource = {
    ...existingEvent.data,
    summary: title,
    description,
    start: {
      dateTime: startTime,
      timeZone: timezone || organizationTimezone,
    },
    end: {
      dateTime: endTime,
      timeZone: timezone || organizationTimezone,
    },
    attendees: attendees.map(email => ({ email, responseStatus: "needsAction" })),
    conferenceData: {
      createRequest: {
        requestId: `interview-${Date.now()}`,
        conferenceSolutionKey: {
          type: "hangoutsMeet",
        },
      },
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: "email", minutes: 24 * 60 },
        { method: "popup", minutes: 30 },
      ],
    },
  };

  return executeCalendarOperation(() =>
    calendar.events.update({
      calendarId: "primary",
      eventId: eventId,
      resource: updatedEventResource,
      conferenceDataVersion: 1,
      sendUpdates: "all",
    })
  );
}

/**
 * Extract meet link from calendar event
 * @param {Object} event - Calendar event
 * @returns {String|null} - Meet link
 */
export function extractMeetLink(event) {
  return event.data.hangoutLink ||
    event.data.conferenceData?.entryPoints?.find(
      (ep) => ep.entryPointType === "video"
    )?.uri;
}
