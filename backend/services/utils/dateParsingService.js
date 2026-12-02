/**
 * Date Parsing Service for Screening Calls
 * Handles relative date parsing and provides current context for AI analysis
 */

/**
 * Get current date context for AI prompts
 * @returns {Object} Current date information
 */
export function getCurrentDateContext() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  return {
    currentDate: now.toISOString(),
    currentDateString: now.toDateString(),
    currentDay: now.toLocaleDateString('en-US', { weekday: 'long' }),
    currentTime: now.toLocaleTimeString('en-US', { hour12: true }),
    todayISO: today.toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  };
}

/**
 * Parse relative dates mentioned in conversation
 * @param {string} dateString - Raw date string from conversation
 * @param {Date} referenceDate - Reference date (usually current date)
 * @returns {Date|null} Parsed date or null if unparseable
 */
export function parseRelativeDate(dateString, referenceDate = new Date()) {
  if (!dateString || typeof dateString !== 'string') {
    return null;
  }

  const dateStr = dateString.toLowerCase().trim();
  const now = new Date(referenceDate);
  
  // Handle relative days
  if (dateStr.includes('tomorrow')) {
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    return extractTimeAndApply(dateStr, tomorrow);
  }
  
  // Handle "today" with time
  if (dateStr.includes('today')) {
    const today = new Date(now);
    return extractTimeAndApply(dateStr, today);
  }
  
  if (dateStr.includes('this afternoon')) {
    const today = new Date(now);
    today.setHours(14, 0, 0, 0); // 2 PM
    return today;
  }
  
  if (dateStr.includes('this morning')) {
    const today = new Date(now);
    today.setHours(9, 0, 0, 0); // 9 AM
    return today;
  }
  
  if (dateStr.includes('this evening')) {
    const today = new Date(now);
    today.setHours(18, 0, 0, 0); // 6 PM
    return today;
  }
  
  if (dateStr.includes('next week')) {
    const nextWeek = new Date(now);
    nextWeek.setDate(now.getDate() + 7);
    return extractTimeAndApply(dateStr, nextWeek);
  }
  
  // Handle specific weekdays
  const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  for (let i = 0; i < weekdays.length; i++) {
    if (dateStr.includes(weekdays[i])) {
      const targetDay = getNextWeekday(now, i);
      return extractTimeAndApply(dateStr, targetDay);
    }
  }
  
  // Handle "next Monday", "next Friday" etc.
  const nextWeekdayMatch = dateStr.match(/next\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/);
  if (nextWeekdayMatch) {
    const dayIndex = weekdays.indexOf(nextWeekdayMatch[1]);
    const targetDay = getNextWeekday(now, dayIndex, true); // force next week
    return extractTimeAndApply(dateStr, targetDay);
  }
  
  // Handle "in X days"
  const daysMatch = dateStr.match(/in\s+(\d+)\s+days?/);
  if (daysMatch) {
    const daysToAdd = parseInt(daysMatch[1]);
    const futureDate = new Date(now);
    futureDate.setDate(now.getDate() + daysToAdd);
    return extractTimeAndApply(dateStr, futureDate);
  }
  
  // Handle specific dates (try to parse as is)
  try {
    const parsed = new Date(dateString);
    if (!isNaN(parsed.getTime())) {
      return parsed; // Return the parsed date regardless of past/future for rescheduling flexibility
    }
  } catch (e) {
    // Ignore parsing errors
  }
  
  return null;
}

/**
 * Get the next occurrence of a specific weekday
 * @param {Date} fromDate - Starting date
 * @param {number} targetDayIndex - Day index (0 = Monday, 6 = Sunday)
 * @param {boolean} forceNextWeek - Force next week even if today is the target day
 * @returns {Date} Next occurrence of the weekday
 */
function getNextWeekday(fromDate, targetDayIndex, forceNextWeek = false) {
  const result = new Date(fromDate);
  const currentDay = (fromDate.getDay() + 6) % 7; // Convert to Monday = 0 system
  
  let daysToAdd = (targetDayIndex - currentDay + 7) % 7;
  
  // If it's the same day and we don't want to force next week, use today
  if (daysToAdd === 0 && !forceNextWeek) {
    daysToAdd = 0;
  } else if (daysToAdd === 0 && forceNextWeek) {
    daysToAdd = 7;
  }
  
  result.setDate(fromDate.getDate() + daysToAdd);
  return result;
}

/**
 * Extract time from date string and apply to target date
 * @param {string} dateStr - Full date string
 * @param {Date} targetDate - Target date to apply time to
 * @returns {Date} Date with extracted time applied
 */
function extractTimeAndApply(dateStr, targetDate) {
  const result = new Date(targetDate);
  
  // Reset to start of day
  result.setHours(0, 0, 0, 0);
  
  // Extract time patterns
  const timePatterns = [
    /(\d{1,2}):(\d{2})\s*(am|pm)/i,        // "5:30 PM"
    /(\d{1,2})\s*(am|pm)/i,                // "5 PM"
    /at\s+(\d{1,2}):(\d{2})\s*(am|pm)/i,   // "at 5:30 PM"
    /at\s+(\d{1,2})\s*(am|pm)/i,           // "at 5 PM"
    /(\d{1,2}):(\d{2})/,                   // "17:30"
    /at\s+(\d{1,2})/,                      // "at 5"
  ];
  
  for (const pattern of timePatterns) {
    const match = dateStr.match(pattern);
    if (match) {
      let hours = parseInt(match[1]);
      const minutes = match[2] ? parseInt(match[2]) : 0;
      const period = match[3] ? match[3].toLowerCase() : (match.length > 3 && match[match.length - 1] ? match[match.length - 1].toLowerCase() : null);
      
      // Handle AM/PM
      if (period === 'pm' && hours !== 12) {
        hours += 12;
      } else if (period === 'am' && hours === 12) {
        hours = 0;
      }
      
      // Validate hours and minutes
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        result.setHours(hours, minutes, 0, 0);
        return result;
      }
    }
  }
  
  // Common time expressions
  if (dateStr.includes('morning')) {
    result.setHours(9, 0, 0, 0); // 9 AM
  } else if (dateStr.includes('afternoon')) {
    result.setHours(14, 0, 0, 0); // 2 PM
  } else if (dateStr.includes('evening')) {
    result.setHours(18, 0, 0, 0); // 6 PM
  } else if (dateStr.includes('noon')) {
    result.setHours(12, 0, 0, 0); // 12 PM
  } else {
    // Default to 10 AM if no time specified
    result.setHours(10, 0, 0, 0);
  }
  
  return result;
}

/**
 * Format date for AI prompt context
 * @param {Date} date - Date to format
 * @returns {string} Formatted date string
 */
export function formatDateForAI(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Validate and parse candidate-provided date string
 * @param {string} candidateDate - Date string from candidate
 * @returns {Object} Parsing result with success status and parsed date
 */
export function validateAndParseCandidateDate(candidateDate) {
  if (!candidateDate || typeof candidateDate !== 'string') {
    return {
      success: false,
      error: 'No date provided',
      parsedDate: null,
      originalInput: candidateDate
    };
  }

  const parsedDate = parseRelativeDate(candidateDate);
  
  if (!parsedDate || isNaN(parsedDate.getTime())) {
    return {
      success: false,
      error: 'Could not parse date - invalid result',
      parsedDate: null,
      originalInput: candidateDate
    };
  }

  // Check if date is reasonable for scheduling (allow some flexibility for rescheduling)
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  
  if (parsedDate < oneDayAgo) {
    // Only reject if it's more than 24 hours in the past
    return {
      success: false,
      error: 'Date is too far in the past (more than 24 hours ago)',
      parsedDate: parsedDate,
      originalInput: candidateDate
    };
  }
  
  // For UTC-based comparison, check if it's the same UTC date
  const nowUTC = new Date(now.getTime());
  const parsedUTC = new Date(parsedDate.getTime());
  
  // Get UTC date strings for proper comparison
  const nowUTCDateString = nowUTC.toISOString().split('T')[0]; // YYYY-MM-DD
  const parsedUTCDateString = parsedUTC.toISOString().split('T')[0]; // YYYY-MM-DD
  
  // Accept any future time without adjustment
  if (parsedDate >= now) {
    console.log(`[DATE PARSING] Accepting future time: ${parsedDate.toISOString()}`);
    return {
      success: true,
      error: null,
      parsedDate: parsedDate,
      originalInput: candidateDate,
      isoString: parsedDate.toISOString(),
      adjusted: false
    };
  }
  
  // If the date is in the past but within the last 2 hours (likely a delay in analysis), 
  // accept it as-is (useful for rapid rescheduling)
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  if (parsedDate >= twoHoursAgo && parsedDate < now) {
    console.log(`[DATE PARSING] Accepting recent past time (within 2 hours): ${parsedDate.toISOString()}`);
    return {
      success: true,
      error: null,
      parsedDate: parsedDate,
      originalInput: candidateDate,
      isoString: parsedDate.toISOString(),
      adjusted: false,
      note: 'Recent past time accepted for delayed processing'
    };
  }
  
  // If the date is in the past but same UTC day, assume candidate meant tomorrow at same time
  if (parsedDate < now && nowUTCDateString === parsedUTCDateString) {
    // Add 24 hours to make it tomorrow at the same time
    const adjustedDate = new Date(parsedDate.getTime() + 24 * 60 * 60 * 1000);
    console.log(`[DATE PARSING] Adjusted past time today to tomorrow (UTC): ${parsedDate.toISOString()} -> ${adjustedDate.toISOString()}`);
    
    return {
      success: true,
      error: null,
      parsedDate: adjustedDate,
      originalInput: candidateDate,
      isoString: adjustedDate.toISOString(),
      adjusted: true,
      adjustmentReason: 'Moved past time today to tomorrow (UTC-based)'
    };
  }

  return {
    success: true,
    error: null,
    parsedDate: parsedDate,
    originalInput: candidateDate,
    isoString: parsedDate.toISOString()
  };
}

export default {
  getCurrentDateContext,
  parseRelativeDate,
  formatDateForAI,
  validateAndParseCandidateDate
};
