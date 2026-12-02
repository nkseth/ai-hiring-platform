'use strict';

/**
 * Template Renderer
 * Handles variable substitution and HTML-to-text conversion for email templates.
 */

const VARIABLE_PATTERN = /\{\{(\w+)\}\}/g;

/**
 * Extract all {{variable}} names from a template string.
 */
export function extractVariables(content) {
  const variables = new Set();
  let match;
  const pattern = new RegExp(VARIABLE_PATTERN.source, 'g');
  while ((match = pattern.exec(content)) !== null) {
    variables.add(match[1]);
  }
  return [...variables];
}

/**
 * Escape HTML special characters to prevent XSS when injecting into templates.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Replace {{variable}} placeholders in content with actual values.
 * Unknown variables are left as-is (not replaced).
 * All values are HTML-escaped to prevent XSS injection.
 *
 * @param {string} content - Template string
 * @param {Object} variables - Key-value map of variable values
 * @returns {string}
 */
export function renderTemplateContent(content, variables = {}) {
  if (!content) return '';
  return content.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    const value = variables[key];
    if (value === null || value === undefined) return '';
    return escapeHtml(value);
  });
}

/**
 * Validate template variables.
 *
 * Checks that all allowedVars (i.e. required vars the template expects) are
 * present in the provided variables object. Extra variables not in allowedVars
 * are always permitted — renderTemplateContent simply ignores them.
 *
 * @param {string[]} allowedVars - Array of variable names the template uses
 * @param {Object} variables - Provided variables
 * @returns {{ valid: boolean, missingVars: string[], invalidVars: string[] }}
 */
export function validateVariables(allowedVars, variables = {}) {
  if (!allowedVars || allowedVars.length === 0) {
    return { valid: true, missingVars: [], invalidVars: [] };
  }

  const missingVars = allowedVars.filter(
    v => !variables.hasOwnProperty(v) || variables[v] === undefined || variables[v] === null
  );

  return {
    valid: missingVars.length === 0,
    missingVars,
    invalidVars: missingVars
  };
}

/**
 * Convert HTML content to plain text for email fallback.
 * Strips tags, decodes entities, collapses whitespace.
 *
 * @param {string} html
 * @returns {string}
 */
export function htmlToText(html) {
  if (!html) return '';

  return html
    // Replace block-level elements with newlines
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<\/tr>/gi, '\n')
    .replace(/<\/td>/gi, '\t')
    .replace(/<\/th>/gi, '\t')
    .replace(/<hr\s*\/?>/gi, '\n---\n')
    // Strip all remaining HTML tags
    .replace(/<[^>]+>/g, '')
    // Decode common HTML entities
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&copy;/gi, '©')
    // Collapse multiple blank lines to two
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Wrap user-provided email body HTML in a base layout.
 *
 * This ensures every email sent through user-created templates has a
 * consistent, professional look with header, body, and footer sections.
 * Hardcoded default templates already have their own full HTML structure,
 * so this should only be applied to DB-sourced templates.
 *
 * @param {string} bodyHtml - The rendered body content (already had variables substituted)
 * @param {Object} options
 * @param {string} [options.organizationName] - Organization name for the header
 * @param {string} [options.year] - Year for the footer copyright
 * @param {string} [options.primaryColor='#2563eb'] - Brand primary color
 * @returns {string}
 */
export function wrapWithBaseLayout(bodyHtml, options = {}) {
  const {
    organizationName = '',
    year = new Date().getFullYear(),
    primaryColor = '#2563eb'
  } = options;

  const headerText = organizationName || 'Notification';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(headerText)}</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;">
    <tr>
      <td align="center" style="padding:24px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background-color:${escapeHtml(primaryColor)};padding:24px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:600;letter-spacing:0.5px;">
                ${escapeHtml(headerText)}
              </h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px;line-height:1.6;color:#1f2937;font-size:15px;">
              ${bodyHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 32px;background-color:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
              <p style="margin:0;font-size:12px;color:#6b7280;">
                &copy; ${escapeHtml(String(year))} ${escapeHtml(headerText)}. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
