# Organization Timezone Service

## ⚠️ Important Note

This service is **RESERVED FOR FUTURE USE** for business hours scheduling logic only.

## Current Status

**NOT ACTIVELY USED** - All date/time display now uses ISO timestamps (UTC).

## Purpose

This service was originally designed to handle timezone-aware scheduling and can be used in the future for:

- ✅ **Business hours validation** - Ensure calls are scheduled during working hours
- ✅ **Multi-timezone scheduling** - Schedule across different organization timezones
- ✅ **Holiday exclusion** - Avoid scheduling on holidays
- ✅ **Smart rescheduling** - Find next available business time slot

## What It's NOT For

- ❌ **Display formatting** - Use ISO timestamps; let frontend handle conversion
- ❌ **Feedback messages** - Always use `.toISOString()` in backend
- ❌ **API responses** - Return ISO timestamps only

## Key Functions

### `getOrganizationTimezone(prisma, organizationId)`
Returns organization timezone configuration with 4-level fallback:
1. Organization's explicit timezone setting
2. Country-based timezone mapping (150+ countries)
3. UTC fallback

### `getNextBusinessTime(orgTimezone, fromDate, minDelayMinutes)`
Calculate next available time during business hours.

### `isWithinBusinessHours(time, orgTimezone)`
Check if a time falls within working hours.

### `adjustCandidateTimeForBusinessHours(candidateSuggestedTime, orgTimezone)`
Adjust candidate-suggested time to nearest business hours.

## When to Use

**Only use this service when you need to:**
1. Schedule automated calls during business hours
2. Calculate "next available slot" for rescheduling
3. Validate that a proposed time is during working hours
4. Implement smart scheduling algorithms

**Do NOT use for:**
- Displaying dates to users (use ISO → frontend converts)
- Formatting feedback messages (use `.toISOString()`)
- API responses (always ISO)

## Current Implementation

As of the latest update:
- ✅ All feedback messages use ISO timestamps
- ✅ All API responses use ISO timestamps  
- ✅ All logs use ISO timestamps
- ✅ Frontend handles timezone conversion for display
- 🔮 This service kept for potential future business hours features

## Example: Future Business Hours Scheduling

```javascript
// Future use case: Schedule call during business hours
import { getOrganizationTimezone, getNextBusinessTime } from './organizationTimezoneService.js';

// Get organization config
const orgConfig = await getOrganizationTimezone(prisma, organizationId);

// Find next available time slot (30 minutes from now, during business hours)
const nextSlot = getNextBusinessTime(orgConfig, new Date(), 30);

// Schedule the call
await scheduleCall({
  scheduledAt: nextSlot.toISOString() // Still return ISO!
});
```

## Migration Summary

**What Changed:**
- Removed timezone formatting from `callInitiationService.js`
- Removed timezone formatting from `conversationRouter.js`
- Removed timezone from `screeningInterface.js` rescheduling
- Removed timezone from `reschedulingService.js` feedback
- Simplified `googleCalendarService.js` to remove timezone parameter

**What Stayed:**
- `organizationTimezoneService.js` (for future business hours logic)
- Database timezone fields (organization.timezone, organization.businessHours)
- Country timezone mappings (150+ countries)

## Related Documentation

- `/docs/TIMEZONE_AWARE_IMPLEMENTATION_COMPLETE.md` - ISO timestamp implementation guide
- `/docs/ORGANIZATION_TIMEZONE_SAMPLE_DATA.md` - Sample timezone data
- `/docs/TIMEZONE_FALLBACK_SCENARIOS.md` - Fallback logic details

---

**Last Updated:** November 1, 2025  
**Status:** Reserved for future use, not currently active
