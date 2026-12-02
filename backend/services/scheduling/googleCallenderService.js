import { google } from "googleapis";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";

dayjs.extend(utc);

class GoogleCalendarService {
  constructor(userTokens) {
    // Accept tokens as an argument
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URL
    );

    if (!userTokens || !userTokens.refresh_token) {
      throw new Error("User Google tokens are not provided or are invalid.");
    }

    // Set credentials from the provided user tokens
    this.oauth2Client.setCredentials({
      refresh_token: userTokens.refresh_token,
      access_token: userTokens.access_token, // Optional, can be refreshed
    });

    this.calendar = google.calendar({ version: "v3", auth: this.oauth2Client });
  }

  /**
   * Get available time slots from Google Calendar
   * @param {string} startDate - Start date in ISO format
   * @param {string} endDate - End date in ISO format  
   * @param {number} slotDuration - Slot duration in minutes (default: 30)
   * @param {Object} organizationConfig - Organization business hours config (optional)
   */
  async getAvailableSlots(startDate, endDate, slotDuration = 30, organizationConfig = null) {
    try {
      // Get busy times from calendar
      const response = await this.calendar.freebusy.query({
        requestBody: {
          timeMin: startDate,
          timeMax: endDate,
          items: [{ id: "primary" }],
        },
      });

      const busyTimes = response.data.calendars.primary.busy || [];

      // Generate available slots with organization-specific config
      return this.generateAvailableSlots(
        startDate,
        endDate,
        busyTimes,
        slotDuration,
        organizationConfig
      );
    } catch (error) {
      console.error("Error fetching Google Calendar data:", error);
      throw new Error("Failed to fetch calendar availability");
    }
  }

  /**
   * Generate available time slots excluding busy times
   * @param {string} startDate - Start date in ISO format
   * @param {string} endDate - End date in ISO format
   * @param {Array} busyTimes - Array of busy time slots
   * @param {number} slotDuration - Slot duration in minutes
   * @param {Object} organizationConfig - Organization business hours config (optional)
   */
  generateAvailableSlots(startDate, endDate, busyTimes, slotDuration, organizationConfig = null) {
    const slots = [];
    
    // Use organization config or default business hours (all in UTC)
    const businessHours = organizationConfig ? {
      start: organizationConfig.startHour || 9,
      end: organizationConfig.endHour || 18,
      days: organizationConfig.workingDays || [1, 2, 3, 4, 5]
    } : {
      start: 9, // 9 AM
      end: 18, // 6 PM
      days: [1, 2, 3, 4, 5] // Monday to Friday
    };

    // Work with UTC timestamps
    const start = dayjs(startDate);
    const end = dayjs(endDate);

    let current = start;
    while (current.isBefore(end)) {
      // Check if current time is within business hours
      if (this.isBusinessHours(current, businessHours)) {
        const slotEnd = current.add(slotDuration, "minute");

        // Check if slot conflicts with busy times
        const isAvailable = !busyTimes.some((busy) => {
          const busyStart = dayjs(busy.start);
          const busyEnd = dayjs(busy.end);
          return current.isBefore(busyEnd) && slotEnd.isAfter(busyStart);
        });

        if (isAvailable) {
          slots.push({
            start: current.toISOString(),
            end: slotEnd.toISOString(),
            display: current.format("dddd, MMM D YYYY, h:mm A"),
            timezone: businessHours.timezone
          });
        }
      }

      current = current.add(15, "minute"); // Check every 15 minutes for better granularity
    }

    return slots;
  }

  /**
   * Check if time is within business hours
   */
  isBusinessHours(time, businessHours) {
    const hour = time.hour();
    const dayOfWeek = time.day();

    return (
      businessHours.days.includes(dayOfWeek) &&
      hour >= businessHours.start &&
      hour < businessHours.end
    );
  }

  /**
   * Create a calendar event
   */
  async createCalendarEvent(eventDetails) {
    try {
      const event = {
        summary: eventDetails.title || "Interview with hireflow.example.com",
        description:
          eventDetails.description ||
          "Interview scheduled via hireflow.example.com platform",
        start: {
          dateTime: eventDetails.start,
          timeZone: "UTC",
        },
        end: {
          dateTime: eventDetails.end,
          timeZone: "UTC",
        },
        attendees: eventDetails.attendees || [],
        conferenceData: {
          createRequest: {
            requestId: `interview-${Date.now()}`,
            conferenceSolutionKey: {
              type: "hangoutsMeet",
            },
          },
        },
      };

      const response = await this.calendar.events.insert({
        calendarId: "primary",
        resource: event,
        conferenceDataVersion: 1,
      });

      return {
        id: response.data.id,
        meetingLink: response.data.conferenceData?.entryPoints?.[0]?.uri,
        htmlLink: response.data.htmlLink,
      };
    } catch (error) {
      console.error("Error creating Google Calendar event:", error);
      throw new Error("Failed to create calendar event");
    }
  }

  /**
   * Update a calendar event
   */
  async updateCalendarEvent(eventId, eventDetails) {
    try {
      const event = {
        summary: eventDetails.title || "Interview with hireflow.example.com",
        description:
          eventDetails.description ||
          "Interview scheduled via hireflow.example.com platform",
        start: {
          dateTime: eventDetails.start,
          timeZone: "UTC",
        },
        end: {
          dateTime: eventDetails.end,
          timeZone: "UTC",
        },
        attendees: eventDetails.attendees || [],
      };

      const response = await this.calendar.events.update({
        calendarId: "primary",
        eventId: eventId,
        resource: event,
      });

      return response.data;
    } catch (error) {
      console.error("Error updating Google Calendar event:", error);
      throw new Error("Failed to update calendar event");
    }
  }

  /**
   * Delete a calendar event
   */
  async deleteCalendarEvent(eventId) {
    try {
      await this.calendar.events.delete({
        calendarId: "primary",
        eventId: eventId,
      });
      return true;
    } catch (error) {
      console.error("Error deleting Google Calendar event:", error);
      throw new Error("Failed to delete calendar event");
    }
  }
}

export default GoogleCalendarService;
