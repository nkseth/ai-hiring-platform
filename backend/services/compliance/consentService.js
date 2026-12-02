/**
 * Consent Management Service
 * Handles GDPR/CCPA consent operations for candidates
 * 
 * Provides:
 * - grantConsent: Grant consent for a specific purpose
 * - revokeConsent: Revoke consent for a specific purpose
 * - getConsentStatus: Get all consent records for a candidate
 * - exportPersonalData: Export candidate's personal data (right to portability)
 * - deletePersonalData: Delete candidate's personal data (right to erasure)
 * - recordObjection: Record objection to processing
 * - getAuditLog: Get audit trail for consent changes
 */

const CONSENT_TYPES = ['STORAGE', 'ANALYTICS', 'COMMUNICATION', 'AI_PROCESSING'];

/**
 * Grant consent for a specific purpose
 * @param {object} prisma - Prisma client instance
 * @param {object} options - Consent options
 * @param {number} options.candidateId - Candidate ID
 * @param {string} options.consentType - Consent type (STORAGE, ANALYTICS, COMMUNICATION, AI_PROCESSING)
 * @param {string} [options.ipAddress] - IP address of the request
 * @param {string} [options.userAgent] - User agent string
 * @param {string} [options.legalBasis] - Legal basis (consent, legitimate_interest, contract)
 * @param {string} [options.purpose] - Purpose description
 * @param {number} [options.retentionDays] - Retention period in days
 * @param {boolean} [options.thirdPartyShare] - Whether data is shared with third parties
 * @param {number} [options.performedBy] - User performing the action
 * @returns {Promise<object>} Updated consent record
 */
export async function grantConsent(prisma, { 
  candidateId, 
  consentType, 
  ipAddress, 
  userAgent, 
  legalBasis = 'consent',
  purpose,
  retentionDays,
  thirdPartyShare = false,
  performedBy
}) {
  // Validate consent type
  if (!CONSENT_TYPES.includes(consentType)) {
    throw new Error(`Invalid consent type: ${consentType}. Must be one of: ${CONSENT_TYPES.join(', ')}`);
  }

  // Get current consent record to preserve version
  const existingConsent = await prisma.candidateConsent.findUnique({
    where: {
      candidateId_consentType: {
        candidateId,
        consentType
      }
    }
  });

  const newVersion = existingConsent ? existingConsent.version + 1 : 1;

  // Upsert consent record
  const consent = await prisma.candidateConsent.upsert({
    where: {
      candidateId_consentType: {
        candidateId,
        consentType
      }
    },
    create: {
      candidateId,
      consentType,
      granted: true,
      grantedAt: new Date(),
      version: newVersion,
      userAgent,
      legalBasis,
      purpose,
      retentionDays,
      thirdPartyShare
    },
    update: {
      granted: true,
      grantedAt: new Date(),
      revokedAt: null,
      version: newVersion,
      ipAddress,
      userAgent,
      legalBasis,
      purpose,
      retentionDays,
      thirdPartyShare
    }
  });

  // Create audit log entry
  await prisma.consentAuditLog.create({
    data: {
      candidateId,
      consentType,
      action: existingConsent && existingConsent.granted ? 'UPDATED' : 'GRANTED',
      previousValue: existingConsent ? {
        granted: existingConsent.granted,
        grantedAt: existingConsent.grantedAt?.toISOString(),
        revokedAt: existingConsent.revokedAt?.toISOString(),
        version: existingConsent.version,
        legalBasis: existingConsent.legalBasis
      } : null,
      newValue: {
        granted: true,
        grantedAt: consent.grantedAt?.toISOString(),
        version: newVersion,
        legalBasis,
        thirdPartyShare
      },
      ipAddress,
      userAgent,
      performedBy
    }
  });

  return consent;
}

/**
 * Revoke consent for a specific purpose
 * @param {object} prisma - Prisma client instance
 * @param {object} options - Revocation options
 * @param {number} options.candidateId - Candidate ID
 * @param {string} options.consentType - Consent type
 * @param {string} [options.ipAddress] - IP address
 * @param {string} [options.userAgent] - User agent
 * @param {string} [options.reason] - Reason for revocation
 * @param {number} [options.performedBy] - User performing the action
 * @returns {Promise<object>} Updated consent record
 */
export async function revokeConsent(prisma, { 
  candidateId, 
  consentType, 
  ipAddress, 
  userAgent,
  reason,
  performedBy 
}) {
  // Validate consent type
  if (!CONSENT_TYPES.includes(consentType)) {
    throw new Error(`Invalid consent type: ${consentType}. Must be one of: ${CONSENT_TYPES.join(', ')}`);
  }

  const existingConsent = await prisma.candidateConsent.findUnique({
    where: {
      candidateId_consentType: {
        candidateId,
        consentType
      }
    }
  });

  if (!existingConsent) {
    throw new Error(`No consent record found for candidate ${candidateId} and type ${consentType}`);
  }

  // Update consent record
  const consent = await prisma.candidateConsent.update({
    where: {
      candidateId_consentType: {
        candidateId,
        consentType
      }
    },
    data: {
      granted: false,
      revokedAt: new Date(),
      version: existingConsent.version + 1,
      ipAddress,
      userAgent
    }
  });

  // Create audit log entry
  await prisma.consentAuditLog.create({
    data: {
      candidateId,
      consentType,
      action: 'REVOKED',
      previousValue: {
        granted: existingConsent.granted,
        grantedAt: existingConsent.grantedAt?.toISOString(),
        version: existingConsent.version
      },
      newValue: {
        granted: false,
        revokedAt: consent.revokedAt?.toISOString(),
        version: consent.version
      },
      ipAddress,
      userAgent,
      reason,
      performedBy
    }
  });

  return consent;
}

/**
 * Get all consent status for a candidate
 * @param {object} prisma - Prisma client instance
 * @param {number} candidateId - Candidate ID
 * @returns {Promise<object>} All consent records
 */
export async function getConsentStatus(prisma, candidateId) {
  const consents = await prisma.candidateConsent.findMany({
    where: { candidateId },
    orderBy: { consentType: 'asc' }
  });

  // Return as object with consent types as keys
  const status = {};
  for (const type of CONSENT_TYPES) {
    const consent = consents.find(c => c.consentType === type);
    status[type] = {
      granted: consent?.granted ?? false,
      grantedAt: consent?.grantedAt,
      revokedAt: consent?.revokedAt,
      version: consent?.version ?? 0,
      legalBasis: consent?.legalBasis,
      thirdPartyShare: consent?.thirdPartyShare ?? false,
      retentionDays: consent?.retentionDays,
      purpose: consent?.purpose
    };
  }

  return status;
}

/**
 * Export candidate's personal data (Right to Portability - GDPR Article 20)
 * @param {object} prisma - Prisma client instance
 * @param {number} candidateId - Candidate ID
 * @param {string} [ipAddress] - IP address
 * @param {string} [userAgent] - User agent
 * @returns {Promise<object>} Machine-readable data bundle
 */
export async function exportPersonalData(prisma, { candidateId, ipAddress, userAgent }) {
  // Get all consent records
  const consents = await prisma.candidateConsent.findMany({
    where: { candidateId }
  });

  // Get candidate info (basic details)
  const candidate = await prisma.jobUser.findUnique({
    where: { id: candidateId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      createdAt: true
    }
  });

  // Get audit log
  const auditLogs = await prisma.consentAuditLog.findMany({
    where: { candidateId },
    orderBy: { createdAt: 'desc' },
    take: 100
  });

  // Create export bundle
  const exportBundle = {
    exportDate: new Date().toISOString(),
    dataSubject: {
      candidateId: candidate?.id,
      name: candidate ? `${candidate.firstName} ${candidate.lastName}`.trim() : null,
      email: candidate?.email,
      registeredAt: candidate?.createdAt?.toISOString()
    },
    consents: consents.map(c => ({
      type: c.consentType,
      granted: c.granted,
      grantedAt: c.grantedAt?.toISOString(),
      revokedAt: c.revokedAt?.toISOString(),
      version: c.version,
      legalBasis: c.legalBasis,
      thirdPartyShare: c.thirdPartyShare,
      retentionDays: c.retentionDays
    })),
    auditTrail: auditLogs.map(log => ({
      timestamp: log.createdAt.toISOString(),
      action: log.action,
      consentType: log.consentType,
      previousValue: log.previousValue,
      newValue: log.newValue,
      performedBy: log.performedBy
    })),
    dataFormat: 'JSON',
    rightExercised: 'RIGHT_TO_PORTABILITY'
  };

  // Create audit log entry for the export
  await prisma.consentAuditLog.create({
    data: {
      candidateId,
      consentType: 'STORAGE', // Generic consent type for export action
      action: 'EXPORTED',
      newValue: {
        exportDate: exportBundle.exportDate,
        format: 'JSON'
      },
      ipAddress,
      userAgent
    }
  });

  return exportBundle;
}

/**
 * Delete candidate's personal data (Right to Erasure - GDPR Article 17)
 * @param {object} prisma - Prisma client instance
 * @param {object} options - Deletion options
 * @param {number} options.candidateId - Candidate ID
 * @param {string} [options.ipAddress] - IP address
 * @param {string} [options.userAgent] - User agent
 * @param {string} [options.reason] - Reason for deletion request
 * @param {number} [options.performedBy] - User performing the action
 * @returns {Promise<object>} Deletion confirmation
 */
export async function deletePersonalData(prisma, { 
  candidateId, 
  ipAddress, 
  userAgent,
  reason,
  performedBy 
}) {
  // Check if candidate exists
  const candidate = await prisma.jobUser.findUnique({
    where: { id: candidateId }
  });

  if (!candidate) {
    throw new Error(`Candidate with ID ${candidateId} not found`);
  }

  // Get current consent status before deletion
  const currentConsents = await prisma.candidateConsent.findMany({
    where: { candidateId }
  });

  // Revoke all consents first (keep audit trail)
  for (const consent of currentConsents) {
    if (consent.granted) {
      await prisma.candidateConsent.update({
        where: { id: consent.id },
        data: {
          granted: false,
          revokedAt: new Date(),
          version: consent.version + 1
        }
      });

      await prisma.consentAuditLog.create({
        data: {
          candidateId,
          consentType: consent.consentType,
          action: 'DELETED',
          previousValue: {
            granted: true,
            version: consent.version
          },
          newValue: {
            granted: false,
            reason: 'RIGHT_TO_ERASURE exercised'
          },
          ipAddress,
          userAgent,
          reason,
          performedBy
        }
      });
    }
  }

  // Note: Actual data deletion should be handled carefully
  // GDPR Article 17 allows retention for legal obligations
  // This implementation revokes consent (soft delete of consent permissions)
  // Actual candidate data deletion would require careful consideration
  // of legal obligations, ongoing contracts, etc.

  return {
    candidateId,
    status: 'CONSENTS_REVOKED',
    message: 'All consents have been revoked. Personal data retention is subject to legal obligations.',
    deletedAt: new Date().toISOString(),
    auditLogCreated: true
  };
}

/**
 * Record objection to processing (Right to Object - GDPR Article 21)
 * @param {object} prisma - Prisma client instance
 * @param {object} options - Objection options
 * @param {number} options.candidateId - Candidate ID
 * @param {string} options.consentType - Consent type to object to
 * @param {string} [options.ipAddress] - IP address
 * @param {string} [options.userAgent] - User agent
 * @param {string} [options.reason] - Reason for objection
 * @param {number} [options.performedBy] - User performing the action
 * @returns {Promise<object>} Objection confirmation
 */
export async function recordObjection(prisma, { 
  candidateId, 
  consentType, 
  ipAddress, 
  userAgent,
  reason,
  performedBy 
}) {
  // Validate consent type
  if (!CONSENT_TYPES.includes(consentType)) {
    throw new Error(`Invalid consent type: ${consentType}. Must be one of: ${CONSENT_TYPES.join(', ')}`);
  }

  // Check if there's an existing consent
  const existingConsent = await prisma.candidateConsent.findUnique({
    where: {
      candidateId_consentType: {
        candidateId,
        consentType
      }
    }
  });

  // Create/update consent to reflect objection
  const consent = await prisma.candidateConsent.upsert({
    where: {
      candidateId_consentType: {
        candidateId,
        consentType
      }
    },
    create: {
      candidateId,
      consentType,
      granted: false,
      revokedAt: new Date(),
      version: 1,
      ipAddress,
      userAgent,
      reason,
      legalBasis: 'objection'
    },
    update: {
      granted: false,
      revokedAt: new Date(),
      version: existingConsent ? existingConsent.version + 1 : 1,
      ipAddress,
      userAgent,
      reason,
      legalBasis: 'objection'
    }
  });

  // Create audit log entry
  await prisma.consentAuditLog.create({
    data: {
      candidateId,
      consentType,
      action: 'DELETED', // Objection results in stopping processing
      previousValue: existingConsent ? {
        granted: existingConsent.granted,
        version: existingConsent.version
      } : null,
      newValue: {
        granted: false,
        objection: true,
        reason,
        version: consent.version
      },
      ipAddress,
      userAgent,
      reason,
      performedBy
    }
  });

  return {
    candidateId,
    consentType,
    objected: true,
    message: `Objection recorded for ${consentType}. Processing has been suspended.`,
    recordedAt: new Date().toISOString()
  };
}

/**
 * Get consent audit log for a candidate
 * @param {object} prisma - Prisma client instance
 * @param {number} candidateId - Candidate ID
 * @param {string} [consentType] - Filter by consent type
 * @param {number} [limit=50] - Number of records to return
 * @returns {Promise<object>} Audit log entries
 */
export async function getAuditLog(prisma, { candidateId, consentType, limit = 50 }) {
  const where = { candidateId };
  if (consentType) {
    if (!CONSENT_TYPES.includes(consentType)) {
      throw new Error(`Invalid consent type: ${consentType}`);
    }
    where.consentType = consentType;
  }

  const logs = await prisma.consentAuditLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit
  });

  return {
    candidateId,
    total: logs.length,
    logs: logs.map(log => ({
      id: log.id,
      timestamp: log.createdAt.toISOString(),
      action: log.action,
      consentType: log.consentType,
      previousValue: log.previousValue,
      newValue: log.newValue,
      ipAddress: log.ipAddress,
      reason: log.reason,
      performedBy: log.performedBy
    }))
  };
}

/**
 * Check if candidate has given consent for a specific purpose
 * @param {object} prisma - Prisma client instance
 * @param {number} candidateId - Candidate ID
 * @param {string} consentType - Consent type to check
 * @returns {Promise<boolean>} Whether consent is granted
 */
export async function hasConsent(prisma, { candidateId, consentType }) {
  if (!CONSENT_TYPES.includes(consentType)) {
    throw new Error(`Invalid consent type: ${consentType}`);
  }

  const consent = await prisma.candidateConsent.findUnique({
    where: {
      candidateId_consentType: {
        candidateId,
        consentType
      }
    }
  });

  return consent?.granted ?? false;
}

export default {
  grantConsent,
  revokeConsent,
  getConsentStatus,
  exportPersonalData,
  deletePersonalData,
  recordObjection,
  getAuditLog,
  hasConsent,
  CONSENT_TYPES
};
