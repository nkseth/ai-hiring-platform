/**
 * Organization Timezone Service
 * Handles timezone-aware business hours for screening job scheduling
 */

/**
 * Default business hours configuration
 */
const DEFAULT_BUSINESS_HOURS = {
  startHour: 9,    // 9 AM
  endHour: 18,     // 6 PM
  workingDays: [1, 2, 3, 4, 5], // Monday to Friday (0 = Sunday, 6 = Saturday)
  timezone: 'UTC'
};

/**
 * Validate business hours configuration
 * @param {Object} businessHours - Business hours object to validate
 * @returns {Object} - Validation result
 */
export function validateBusinessHours(businessHours) {
  const errors = [];
  
  if (!businessHours || typeof businessHours !== 'object') {
    return { valid: false, errors: ['Business hours must be an object'] };
  }
  
  // Validate startHour
  if (typeof businessHours.startHour !== 'number' || businessHours.startHour < 0 || businessHours.startHour > 23) {
    errors.push('startHour must be a number between 0 and 23');
  }
  
  // Validate endHour
  if (typeof businessHours.endHour !== 'number' || businessHours.endHour < 0 || businessHours.endHour > 24) {
    errors.push('endHour must be a number between 0 and 24');
  }
  
  // Validate working days
  if (!Array.isArray(businessHours.workingDays)) {
    errors.push('workingDays must be an array');
  } else {
    const validDays = businessHours.workingDays.every(day => 
      typeof day === 'number' && day >= 0 && day <= 6
    );
    if (!validDays) {
      errors.push('workingDays must contain numbers between 0 (Sunday) and 6 (Saturday)');
    }
  }
  
  // Validate time logic
  if (businessHours.startHour >= businessHours.endHour) {
    errors.push('startHour must be less than endHour');
  }
  
  return { valid: errors.length === 0, errors };
}

/**
 * Get organization's timezone and business hours
 * @param {Object} prisma - Prisma client instance
 * @param {number} organizationId - Organization ID
 * @returns {Promise<Object>} - Organization timezone configuration
 */
export async function getOrganizationTimezone(prisma, organizationId) {
  try {
    // First, try to get organization's timezone configuration
    const org = await prisma.organizations.findUnique({
      where: { id: organizationId },
      select: {
        id: true,
        countryCode: true,
        timezone: true, // If this field exists
        businessHours: true, // If this field exists
        // Fallback to country-based timezone
      }
    });

    if (!org) {
      console.warn(`[TIMEZONE] Organization ${organizationId} not found, using default timezone`);
      return DEFAULT_BUSINESS_HOURS;
    }

    // If organization has explicit timezone configuration, use it
    if (org.timezone) {
      const businessHours = org.businessHours && typeof org.businessHours === 'object' ? org.businessHours : {};
      return {
        ...DEFAULT_BUSINESS_HOURS,
        timezone: org.timezone,
        ...businessHours
      };
    }

    // Fallback to country-based timezone mapping
    const countryTimezoneMap = {
      // North America
      'US': 'America/New_York',
      'CA': 'America/Toronto',
      'MX': 'America/Mexico_City',
      'GT': 'America/Guatemala',
      'BZ': 'America/Belize',
      'CR': 'America/Costa_Rica',
      'HN': 'America/Tegucigalpa',
      'NI': 'America/Managua',
      'PA': 'America/Panama',
      'SV': 'America/El_Salvador',
      
      // South America
      'BR': 'America/Sao_Paulo',
      'AR': 'America/Argentina/Buenos_Aires',
      'CL': 'America/Santiago',
      'CO': 'America/Bogota',
      'PE': 'America/Lima',
      'VE': 'America/Caracas',
      'EC': 'America/Guayaquil',
      'BO': 'America/La_Paz',
      'PY': 'America/Asuncion',
      'UY': 'America/Montevideo',
      'GY': 'America/Guyana',
      'SR': 'America/Paramaribo',
      'GF': 'America/Cayenne',
      
      // Europe
      'GB': 'Europe/London',
      'IE': 'Europe/Dublin',
      'FR': 'Europe/Paris',
      'DE': 'Europe/Berlin',
      'IT': 'Europe/Rome',
      'ES': 'Europe/Madrid',
      'PT': 'Europe/Lisbon',
      'NL': 'Europe/Amsterdam',
      'BE': 'Europe/Brussels',
      'CH': 'Europe/Zurich',
      'AT': 'Europe/Vienna',
      'DK': 'Europe/Copenhagen',
      'SE': 'Europe/Stockholm',
      'NO': 'Europe/Oslo',
      'FI': 'Europe/Helsinki',
      'PL': 'Europe/Warsaw',
      'CZ': 'Europe/Prague',
      'SK': 'Europe/Bratislava',
      'HU': 'Europe/Budapest',
      'RO': 'Europe/Bucharest',
      'BG': 'Europe/Sofia',
      'GR': 'Europe/Athens',
      'HR': 'Europe/Zagreb',
      'SI': 'Europe/Ljubljana',
      'RS': 'Europe/Belgrade',
      'BA': 'Europe/Sarajevo',
      'ME': 'Europe/Podgorica',
      'MK': 'Europe/Skopje',
      'AL': 'Europe/Tirane',
      'LT': 'Europe/Vilnius',
      'LV': 'Europe/Riga',
      'EE': 'Europe/Tallinn',
      'BY': 'Europe/Minsk',
      'UA': 'Europe/Kyiv',
      'MD': 'Europe/Chisinau',
      'RU': 'Europe/Moscow',
      'TR': 'Europe/Istanbul',
      'CY': 'Europe/Nicosia',
      'MT': 'Europe/Malta',
      'LU': 'Europe/Luxembourg',
      'LI': 'Europe/Vaduz',
      'AD': 'Europe/Andorra',
      'MC': 'Europe/Monaco',
      'SM': 'Europe/San_Marino',
      'VA': 'Europe/Vatican',
      'IS': 'Atlantic/Reykjavik',
      
      // Asia Pacific
      'IN': 'Asia/Kolkata',
      'CN': 'Asia/Shanghai',
      'JP': 'Asia/Tokyo',
      'KR': 'Asia/Seoul',
      'TH': 'Asia/Bangkok',
      'VN': 'Asia/Ho_Chi_Minh',
      'SG': 'Asia/Singapore',
      'MY': 'Asia/Kuala_Lumpur',
      'ID': 'Asia/Jakarta',
      'PH': 'Asia/Manila',
      'TW': 'Asia/Taipei',
      'HK': 'Asia/Hong_Kong',
      'MO': 'Asia/Macau',
      'KH': 'Asia/Phnom_Penh',
      'LA': 'Asia/Vientiane',
      'MM': 'Asia/Yangon',
      'BD': 'Asia/Dhaka',
      'LK': 'Asia/Colombo',
      'NP': 'Asia/Kathmandu',
      'BT': 'Asia/Thimphu',
      'MV': 'Indian/Maldives',
      'PK': 'Asia/Karachi',
      'AF': 'Asia/Kabul',
      'IR': 'Asia/Tehran',
      'AE': 'Asia/Dubai',
      'SA': 'Asia/Riyadh',
      'QA': 'Asia/Qatar',
      'BH': 'Asia/Bahrain',
      'KW': 'Asia/Kuwait',
      'OM': 'Asia/Muscat',
      'YE': 'Asia/Aden',
      'IQ': 'Asia/Baghdad',
      'SY': 'Asia/Damascus',
      'LB': 'Asia/Beirut',
      'JO': 'Asia/Amman',
      'IL': 'Asia/Jerusalem',
      'PS': 'Asia/Gaza',
      'GE': 'Asia/Tbilisi',
      'AM': 'Asia/Yerevan',
      'AZ': 'Asia/Baku',
      'KZ': 'Asia/Almaty',
      'KG': 'Asia/Bishkek',
      'TJ': 'Asia/Dushanbe',
      'TM': 'Asia/Ashgabat',
      'UZ': 'Asia/Tashkent',
      'MN': 'Asia/Ulaanbaatar',
      'KP': 'Asia/Pyongyang',
      
      // Australia & Oceania
      'AU': 'Australia/Sydney',
      'NZ': 'Pacific/Auckland',
      'FJ': 'Pacific/Fiji',
      'PG': 'Pacific/Port_Moresby',
      'TO': 'Pacific/Tongatapu',
      'WS': 'Pacific/Apia',
      'VU': 'Pacific/Efate',
      'SB': 'Pacific/Guadalcanal',
      'NC': 'Pacific/Noumea',
      'GU': 'Pacific/Guam',
      'PW': 'Pacific/Palau',
      'FM': 'Pacific/Chuuk',
      'MH': 'Pacific/Majuro',
      'KI': 'Pacific/Tarawa',
      'TV': 'Pacific/Funafuti',
      'NR': 'Pacific/Nauru',
      'NU': 'Pacific/Niue',
      'CK': 'Pacific/Rarotonga',
      'PF': 'Pacific/Tahiti',
      
      // Africa
      'ZA': 'Africa/Johannesburg',
      'EG': 'Africa/Cairo',
      'MA': 'Africa/Casablanca',
      'DZ': 'Africa/Algiers',
      'TN': 'Africa/Tunis',
      'LY': 'Africa/Tripoli',
      'SD': 'Africa/Khartoum',
      'ET': 'Africa/Addis_Ababa',
      'KE': 'Africa/Nairobi',
      'TZ': 'Africa/Dar_es_Salaam',
      'UG': 'Africa/Kampala',
      'RW': 'Africa/Kigali',
      'BI': 'Africa/Bujumbura',
      'DJ': 'Africa/Djibouti',
      'SO': 'Africa/Mogadishu',
      'ER': 'Africa/Asmara',
      'NG': 'Africa/Lagos',
      'GH': 'Africa/Accra',
      'CI': 'Africa/Abidjan',
      'SN': 'Africa/Dakar',
      'ML': 'Africa/Bamako',
      'BF': 'Africa/Ouagadougou',
      'NE': 'Africa/Niamey',
      'TD': 'Africa/Ndjamena',
      'CF': 'Africa/Bangui',
      'CM': 'Africa/Douala',
      'GQ': 'Africa/Malabo',
      'GA': 'Africa/Libreville',
      'CG': 'Africa/Brazzaville',
      'CD': 'Africa/Kinshasa',
      'AO': 'Africa/Luanda',
      'ZM': 'Africa/Lusaka',
      'ZW': 'Africa/Harare',
      'BW': 'Africa/Gaborone',
      'NA': 'Africa/Windhoek',
      'SZ': 'Africa/Mbabane',
      'LS': 'Africa/Maseru',
      'MW': 'Africa/Blantyre',
      'MZ': 'Africa/Maputo',
      'MG': 'Indian/Antananarivo',
      'MU': 'Indian/Mauritius',
      'SC': 'Indian/Mahe',
      'KM': 'Indian/Comoro',
      'YT': 'Indian/Mayotte',
      'RE': 'Indian/Reunion',
      'SH': 'Atlantic/St_Helena',
      'CV': 'Atlantic/Cape_Verde',
      'ST': 'Africa/Sao_Tome',
      'GN': 'Africa/Conakry',
      'GW': 'Africa/Bissau',
      'SL': 'Africa/Freetown',
      'LR': 'Africa/Monrovia',
      'TG': 'Africa/Lome',
      'BJ': 'Africa/Porto-Novo',
      'GM': 'Africa/Banjul',
      'MR': 'Africa/Nouakchott',
      
      // Caribbean
      'JM': 'America/Jamaica',
      'CU': 'America/Havana',
      'DO': 'America/Santo_Domingo',
      'HT': 'America/Port-au-Prince',
      'TT': 'America/Port_of_Spain',
      'BB': 'America/Barbados',
      'GD': 'America/Grenada',
      'LC': 'America/St_Lucia',
      'VC': 'America/St_Vincent',
      'AG': 'America/Antigua',
      'KN': 'America/St_Kitts',
      'DM': 'America/Dominica',
      'BS': 'America/Nassau',
      'BZ': 'America/Belize',
      'SR': 'America/Paramaribo',
      'GY': 'America/Guyana',
      'AW': 'America/Aruba',
      'CW': 'America/Curacao',
      'BQ': 'America/Kralendijk',
      'SX': 'America/Lower_Princes',
      'MF': 'America/Marigot',
      'BL': 'America/St_Barthelemy',
      'GP': 'America/Guadeloupe',
      'MQ': 'America/Martinique',
      'AI': 'America/Anguilla',
      'MS': 'America/Montserrat',
      'VG': 'America/Tortola',
      'VI': 'America/St_Thomas',
      'TC': 'America/Grand_Turk',
      'KY': 'America/Cayman',
      'PR': 'America/Puerto_Rico'
    };
    
    if (org.countryCode) {
      const timezone = countryTimezoneMap[org.countryCode];
      
      if (timezone) {
        console.log(`[TIMEZONE] Using country-mapped timezone ${timezone} for ${org.countryCode}`);
        return {
          ...DEFAULT_BUSINESS_HOURS,
          timezone: timezone
        };
      }
    }

    // Ultimate fallback
    console.warn(`[TIMEZONE] No timezone found for organization ${organizationId}, using UTC`);
    return DEFAULT_BUSINESS_HOURS;
    
  } catch (error) {
    console.error(`[TIMEZONE] Error getting organization timezone:`, error);
    return DEFAULT_BUSINESS_HOURS;
  }
}

/**
 * Get the next available business time for an organization
 * @param {Object} orgTimezone - Organization timezone configuration
 * @param {Date} fromDate - Starting date (optional, defaults to now)
 * @param {number} minDelayMinutes - Minimum delay in minutes (optional, defaults to 5)
 * @returns {Date} - Next available business time
 */
export function getNextBusinessTime(orgTimezone = DEFAULT_BUSINESS_HOURS, fromDate = new Date(), minDelayMinutes = 5) {
  try {
    // Create date in organization's timezone
    const orgTime = new Date(fromDate.toLocaleString("en-US", { timeZone: orgTimezone.timezone }));
    
    // Add minimum delay
    const candidateTime = new Date(orgTime.getTime() + (minDelayMinutes * 60 * 1000));
    
    // Check if it's already within business hours
    if (isWithinBusinessHours(candidateTime, orgTimezone)) {
      // Convert back to UTC for storage
      return convertToUTC(candidateTime, orgTimezone.timezone);
    }
    
    // Find next business day/time
    let nextBusinessTime = new Date(candidateTime);
    
    // If it's past business hours today, move to start of next business day
    if (candidateTime.getHours() >= orgTimezone.endHour) {
      nextBusinessTime.setDate(nextBusinessTime.getDate() + 1);
      nextBusinessTime.setHours(orgTimezone.startHour, 0, 0, 0);
    } else if (candidateTime.getHours() < orgTimezone.startHour) {
      // If it's before business hours, set to start of business hours today
      nextBusinessTime.setHours(orgTimezone.startHour, 0, 0, 0);
    }
    
    // Skip weekends and find next working day
    while (!orgTimezone.workingDays.includes(nextBusinessTime.getDay())) {
      nextBusinessTime.setDate(nextBusinessTime.getDate() + 1);
      nextBusinessTime.setHours(orgTimezone.startHour, 0, 0, 0);
    }
    
    // Convert back to UTC for storage
    return convertToUTC(nextBusinessTime, orgTimezone.timezone);
    
  } catch (error) {
    console.error('[TIMEZONE] Error calculating next business time:', error);
    // Fallback to 24 hours from now
    return new Date(Date.now() + 24 * 60 * 60 * 1000);
  }
}

/**
 * Check if a time is within business hours
 * @param {Date} time - Time to check (in organization timezone)
 * @param {Object} orgTimezone - Organization timezone configuration
 * @returns {boolean} - Whether time is within business hours
 */
export function isWithinBusinessHours(time, orgTimezone) {
  const hour = time.getHours();
  const dayOfWeek = time.getDay();
  
  return (
    orgTimezone.workingDays.includes(dayOfWeek) &&
    hour >= orgTimezone.startHour &&
    hour < orgTimezone.endHour
  );
}

/**
 * Convert local time to UTC
 * @param {Date} localTime - Local time
 * @param {string} timezone - Timezone identifier
 * @returns {Date} - UTC time
 */
export function convertToUTC(localTime, timezone) {
  try {
    // Create a date string in the target timezone
    const localString = localTime.toLocaleString('sv-SE'); // ISO-like format
    const utcTime = new Date(localString + ' ' + timezone);
    
    // Calculate the offset and adjust
    const localTimeInTargetZone = new Date(localTime.toLocaleString("en-US", { timeZone: timezone }));
    const localTimeInUTC = new Date(localTime.toLocaleString("en-US", { timeZone: "UTC" }));
    const offset = localTimeInTargetZone.getTime() - localTimeInUTC.getTime();
    
    return new Date(localTime.getTime() - offset);
  } catch (error) {
    console.error('[TIMEZONE] Error converting to UTC:', error);
    return localTime; // Fallback to original time
  }
}

/**
 * Format business hours for display
 * @param {Object} orgTimezone - Organization timezone configuration
 * @returns {string} - Human-readable business hours
 */
export function formatBusinessHours(orgTimezone) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const workingDayNames = orgTimezone.workingDays.map(day => days[day]);
  
  const startTime = `${orgTimezone.startHour}:00`;
  const endTime = `${orgTimezone.endHour}:00`;
  
  return `${workingDayNames.join(', ')} ${startTime} - ${endTime} (${orgTimezone.timezone})`;
}

/**
 * Get candidate's suggested time adjusted for organization business hours
 * @param {string} candidateSuggestedTime - Candidate's suggested time (ISO string)
 * @param {Object} orgTimezone - Organization timezone configuration
 * @returns {Object} - Adjustment result
 */
export function adjustCandidateTimeForBusinessHours(candidateSuggestedTime, orgTimezone) {
  try {
    const suggestedTime = new Date(candidateSuggestedTime);
    const orgTime = new Date(suggestedTime.toLocaleString("en-US", { timeZone: orgTimezone.timezone }));
    
    if (isWithinBusinessHours(orgTime, orgTimezone)) {
      return {
        adjusted: false,
        originalTime: suggestedTime,
        finalTime: suggestedTime,
        reason: 'Candidate time is within business hours'
      };
    }
    
    // Adjust to next business time
    const adjustedTime = getNextBusinessTime(orgTimezone, suggestedTime, 0);
    
    return {
      adjusted: true,
      originalTime: suggestedTime,
      finalTime: adjustedTime,
      reason: `Adjusted to next business hours: ${formatBusinessHours(orgTimezone)}`
    };
    
  } catch (error) {
    console.error('[TIMEZONE] Error adjusting candidate time:', error);
    return {
      adjusted: true,
      originalTime: new Date(candidateSuggestedTime),
      finalTime: getNextBusinessTime(orgTimezone),
      reason: 'Error processing candidate time, using next business day'
    };
  }
}

export default {
  getOrganizationTimezone,
  getNextBusinessTime,
  isWithinBusinessHours,
  convertToUTC,
  formatBusinessHours,
  adjustCandidateTimeForBusinessHours,
  validateBusinessHours,
  DEFAULT_BUSINESS_HOURS
};
