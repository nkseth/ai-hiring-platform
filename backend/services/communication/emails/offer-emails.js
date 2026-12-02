/**
 * Offer Email Triggers
 * Uses centralized email queue
 */

import { sendEmailWithFallback, EMAIL_TYPES, PRIORITIES } from '../emailQueue.js';

/**
 * Send offer letter email to candidate
 */
async function sendOfferLetterEmail(email, offerDetails) {
  const {
    candidateName,
    jobTitle,
    jobDescription,
    jobLocation,
    jobType,
    salaryMin,
    salaryMax,
    joiningDate,
    organization,
    offerExpiryDate,
    additionalBenefits,
    contactPerson,
    contactEmail,
    offerUrl,
    organizationId,
    currency
  } = offerDetails;

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

  const formatSalary = (min, max) => {
    if (!min && !max) return 'Competitive';
    
    const minNum = Number(min);
    const maxNum = Number(max);
    
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 0
    });

    if (min && max) return `${formatter.format(minNum)} - ${formatter.format(maxNum)}`;
    if (min) return `${formatter.format(minNum)}+`;
    return `Up to ${formatter.format(maxNum)}`;
  };

  const salary = formatSalary(salaryMin, salaryMax);

  return sendEmailWithFallback({
    emailType: EMAIL_TYPES.OFFER_SENT,
    recipientEmail: email,
    recipientName: candidateName,
    templateData: {
      candidateName,
      jobTitle,
      jobDescription,
      jobLocation,
      jobType,
      salary,
      joiningDate: formatDate(joiningDate),
      organization,
      companyName: organization,
      offerExpiryDate: formatDate(offerExpiryDate),
      additionalBenefits,
      contactPerson,
      contactEmail,
      offerUrl: offerUrl || `https://hireflow.example.com/offers/${offerDetails.offerId}`
    },
    organizationId: organizationId || null,
    priority: PRIORITIES.MEDIUM
  });
}

export {
  sendOfferLetterEmail
};

export default {
  sendOfferLetterEmail
};
