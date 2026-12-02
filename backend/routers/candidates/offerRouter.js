import { sendOfferLetterEmail } from "../../services/communication/emails/offer-emails.js";

/**
 * Routes for managing candidate offers and offer stage progression
 */
async function offerRoutes(fastify, options) {
  
  /**
   * Complete offer level attempt and send offer letter to candidate
   * This route handles the completion of an offer stage level attempt and sends an offer letter email
   */
  fastify.post(
    "/:candidateId/offer/complete",
    {
      schema: {
        description: "Complete offer level attempt and send offer letter to candidate",
        tags: ["offers"],
        params: {
          type: "object",
          properties: {
            candidateId: { type: "integer", description: "Candidate ID" }
          },
          required: ["candidateId"]
        },
        body: {
          type: "object",
          properties: {
            OfferSent: { 
              type: "boolean", 
              description: "Mark candidate as hired and complete offer process" 
            },
            levelAttemptId: { 
              type: "integer", 
              description: "Level attempt ID to complete (optional - will be auto-detected if not provided)" 
            },
            offerDetails: {
              type: "object",
              description: "Optional offer details to override job defaults",
              properties: {
                salaryMin: { type: "integer", description: "Minimum salary offer" },
                salaryMax: { type: "integer", description: "Maximum salary offer" },
                currency: { type: "string", description: "Currency code (e.g. USD, EUR, GBP)" },
                joiningDate: { type: "string", format: "date", description: "Expected joining date" },
                offerExpiryDate: { type: "string", format: "date", description: "Offer expiry date" },
                additionalBenefits: { type: "string", description: "Additional benefits description" },
                contactPerson: { type: "string", description: "Contact person for queries" },
                contactEmail: { type: "string", format: "email", description: "Contact email for queries" },
                feedbackNotes: { type: "string", description: "Internal feedback notes" }
              }
            },
            attemptScore: { 
              type: "number", 
              minimum: 0, 
              maximum: 100, 
              description: "Score for the offer level attempt (not used for offer stage - will be ignored)" 
            },
            summaryFeedback: { 
              type: "string", 
              description: "Summary feedback for the offer completion" 
            }
          },
          required: ["OfferSent"]
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              message: { type: "string" },
              levelAttempt: { type: "object" },
              stageProgress: { type: "object" },
              emailSent: { type: "boolean" },
              candidate: { type: "object" }
            }
          },
          400: {
            type: "object",
            properties: {
              error: { type: "string" }
            }
          },
          404: {
            type: "object",
            properties: {
              error: { type: "string" }
            }
          },
          500: {
            type: "object",
            properties: {
              error: { type: "string" }
            }
          }
        }
      },
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { candidateId } = request.params;
      const { 
        OfferSent, 
        levelAttemptId, 
        offerDetails = {}, 
        summaryFeedback 
      } = request.body;

      const organizationId = request.user.organizationId;
      console.log(request.body)
      // Validate that OfferSent is true
      if (!OfferSent) {
        return reply.status(400).send({ 
          error: "OfferSent must be true to complete the offer process" 
        });
      }

      try {
        // Start a database transaction for data consistency
        const result = await fastify.prisma.$transaction(async (tx) => {
          // 1. Optimized query: Get only essential candidate data
          const candidate = await tx.jobUser.findFirst({
            where: { 
              id: Number(candidateId),
              organizationId: Number(organizationId)
            },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              stageStatus: true,
              job: {
                select: {
                  id: true,
                  title: true,
                  description: true,
                  location: true,
                  jobType: true,
                  salaryMin: true,
                  salaryMax: true,
                  jobCurrency: true,
                  joiningDate: true,
                  organization: {
                    select: {
                      id: true,
                      name: true,
                      email: true
                    }
                  }
                }
              },
              candidateProgress: {
                select: {
                  id: true,
                  currentStageId: true,
                  hiringFlowId: true
                }
              }
            }
          });

          if (!candidate) {
            throw new Error("Candidate not found or does not belong to your organization");
          }

          // 2. Find OFFER stage progress with minimal data
          const offerStageProgress = await tx.stageProgress.findFirst({
            where: {
              candidateProgressId: candidate.candidateProgress.id,
              stage: { stageType: 'OFFER' }
            },
            select: {
              id: true,
              stageId: true,
              status: true,
              attempts: {
                where: { status: 'IN_PROGRESS' },
                select: { id: true, metaData: true, stageProgressId: true },
                orderBy: { createdAt: "desc" },
                take: 1
              }
            }
          });

          if (!offerStageProgress) {
            throw new Error("No OFFER stage found for this candidate");
          }

          // 3. Find or create target stage attempt
          let targetLevelAttempt = null;
          const targetStageProgressId = offerStageProgress.id;

          if (levelAttemptId) {
            targetLevelAttempt = await tx.levelAttempt.findFirst({
              where: {
                id: levelAttemptId,
                stageProgressId: offerStageProgress.id
              },
              select: { id: true, stageProgressId: true, metaData: true }
            });

            if (!targetLevelAttempt) {
              throw new Error("Level attempt not found or not for OFFER stage");
            }
          } else if (offerStageProgress.attempts?.length > 0) {
            targetLevelAttempt = offerStageProgress.attempts[0];
          } else {
            targetLevelAttempt = await tx.levelAttempt.create({
              data: {
                stageProgressId: targetStageProgressId,
                status: 'IN_PROGRESS',
                startedAt: new Date(),
                metaData: {
                  attemptType: 'OFFER',
                  candidateId: Number(candidateId),
                  jobId: candidate.job.id,
                  organizationId: Number(organizationId),
                  autoCreated: true,
                  createdBy: request.user.id
                }
              },
              select: { id: true, stageProgressId: true, metaData: true }
            });
          }

          // 4. Batch update operations for better performance
          const now = new Date();
          
          // Update attempt; stage is completed below
          const updatedLevelAttempt = await tx.levelAttempt.update({
            where: { id: targetLevelAttempt.id },
            data: {
              status: 'COMPLETED',
              completedAt: now,
              attemptScore: null,
              summaryFeedback: summaryFeedback || "Candidate hired successfully",
              metaData: {
                ...(targetLevelAttempt.metaData || {}),
                completedAt: now.toISOString(),
                offerDetails: offerDetails,
                completedBy: request.user.id,
                OfferSent: true
              }
            },
            select: {
              id: true,
              status: true,
              completedAt: true,
              summaryFeedback: true
            }
          });

          const updatedLevelProgress = await tx.stageProgress.update({
            where: { id: targetStageProgressId },
            data: {
              status: 'COMPLETED',
              completedAt: now,
              feedbackNotes: offerDetails.feedbackNotes || "Candidate hired"
            },
            select: {
              id: true,
              status: true,
              completedAt: true
            }
          });

          let updatedStageProgress = null;

          // Finalize offer stage and advance
          if (true) {
            // Batch update operations for stage completion
            const updatePromises = [
              // Complete the OFFER stage
              tx.stageProgress.update({
                where: { id: offerStageProgress.id },
                data: {
                  status: 'COMPLETED',
                  completedAt: now,
                  stageScore: null
                },
                select: { id: true, status: true, completedAt: true }
              }),
              // Update candidate progress to COMPLETED (hired)
              tx.candidateProgress.update({
                where: { id: candidate.candidateProgress.id },
                data: {
                  status: 'COMPLETED',
                  completedAt: now
                }
              }),
              // Update candidate's stage status to HIRED
              tx.jobUser.update({
                where: { id: candidate.id },
                data: { stageStatus: 'HIRED' }
              })
            ];

            // Execute stage completion updates
            const [stageResult] = await Promise.all(updatePromises);
            updatedStageProgress = stageResult;

            // 7. Handle next stage advancement efficiently
            const nextStageProgress = await tx.stageProgress.findFirst({
              where: {
                candidateProgressId: candidate.candidateProgress.id,
                status: 'NOT_STARTED'
              },
              include: {
                stage: {
                  select: { 
                    id: true, 
                    stageName: true, 
                    stageOrder: true 
                  }
                }
              },
              orderBy: { stage: { stageOrder: 'asc' } }
            });

            if (nextStageProgress) {
              console.log(`Advancing from OFFER stage to ${nextStageProgress.stage.stageName}`);
              
              await Promise.all([
                tx.stageProgress.update({
                  where: { id: nextStageProgress.id },
                  data: { status: 'IN_PROGRESS', startedAt: now }
                }),
                tx.candidateProgress.update({
                  where: { id: candidate.candidateProgress.id },
                  data: { currentStageId: nextStageProgress.stage.id }
                })
              ]);
              console.log(`Successfully advanced candidate to stage ${nextStageProgress.stage.stageName}`);
            } else {
              console.log('No next stage available - hiring flow completed');
            }
          }

          return {
            levelAttempt: updatedLevelAttempt,
            levelProgress: updatedLevelProgress,
            stageProgress: updatedStageProgress,
            candidate: candidate,
            job: candidate.job,
            organization: candidate.job.organization
          };
        });

        // Prepare email details for async sending
        const emailOfferDetails = {
          candidateName: `${result.candidate.firstName} ${result.candidate.lastName}`,
          jobTitle: result.job.title,
          jobDescription: result.job.description,
          jobLocation: result.job.location,
          jobType: result.job.jobType,
          salaryMin: offerDetails.salaryMin || result.job.salaryMin,
          salaryMax: offerDetails.salaryMax || result.job.salaryMax,
          currency: offerDetails.currency || result.job.jobCurrency || 'USD',
          joiningDate: offerDetails.joiningDate || result.job.joiningDate,
          organization: result.organization.name,
          organizationId: result.organization.id,
          offerExpiryDate: offerDetails.offerExpiryDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          additionalBenefits: offerDetails.additionalBenefits || null,
          contactPerson: offerDetails.contactPerson || null,
          contactEmail: offerDetails.contactEmail || result.organization.email,
          offerId: result.candidate.id
        };

        // Send email asynchronously to avoid blocking response
        let emailSent = false;
        const emailPromise = sendOfferLetterEmail(result.candidate.email, emailOfferDetails)
          .then(() => {
            console.log(`Offer letter email sent successfully to ${result.candidate.email}`);
            return true;
          })
          .catch((emailError) => {
            console.error("Failed to send offer letter email:", emailError);
            return false;
          });

        // Don't wait for email - respond immediately with success
        // Email will be sent in background
        setImmediate(async () => {
          emailSent = await emailPromise;
        });

        return reply.status(200).send({
          success: true,
          message: "Candidate marked as hired successfully and offer letter is being sent",
          levelAttempt: {
            id: result.levelAttempt.id,
            status: result.levelAttempt.status,
            completedAt: result.levelAttempt.completedAt,
            summaryFeedback: result.levelAttempt.summaryFeedback
          },
          stageProgress: {
            id: result.levelProgress.id,
            status: result.levelProgress.status,
            completedAt: result.levelProgress.completedAt
          },
          emailSent: true, // Indicate email is being processed
          candidate: {
            id: result.candidate.id,
            firstName: result.candidate.firstName,
            lastName: result.candidate.lastName,
            email: result.candidate.email,
            stageStatus: 'HIRED'
          }
        });

      } catch (error) {
        console.error("Error marking candidate as hired:", error);
        
        if (error.message.includes("not found")) {
          return reply.status(404).send({ error: error.message });
        } else if (error.message.includes("Unauthorized") || error.message.includes("mismatch")) {
          return reply.status(400).send({ error: error.message });
        }
        
        return reply.status(500).send({ 
          error: "Failed to mark candidate as hired",
          details: error.message
        });
      }
    }
  );

  /**
   * Get offer stage level attempt details for a candidate
   */
  fastify.get(
    "/:candidateId/offer/status",
    {
      schema: {
        description: "Get offer stage level attempt status for a candidate",
        tags: ["offers"],
        params: {
          type: "object",
          properties: {
            candidateId: { type: "integer", description: "Candidate ID" }
          },
          required: ["candidateId"]
        },
        response: {
          200: {
            type: "object",
            properties: {
              success: { type: "boolean" },
              offerStage: { type: "object" },
              attempts: { type: "array" },
              candidate: { type: "object" }
            }
          },
          404: {
            type: "object",
            properties: {
              error: { type: "string" }
            }
          }
        }
      },
      preValidation: [
        fastify.authenticate,
        fastify.checkOrganizationMembership,
      ],
    },
    async (request, reply) => {
      const { candidateId } = request.params;
      const organizationId = request.user.organizationId;

      try {
        // Optimized query: Get only essential data for offer status
        const candidate = await fastify.prisma.jobUser.findFirst({
          where: { 
            id: Number(candidateId),
            organizationId: Number(organizationId)
          },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            stageStatus: true,
            candidateProgress: {
              select: {
                id: true,
                stageProgressItems: {
                  where: {
                    stage: { stageType: 'OFFER' }
                  },
                  select: {
                    id: true,
                    status: true,
                    startedAt: true,
                    completedAt: true,
                    stage: {
                      select: {
                        id: true,
                        stageName: true,
                        stageType: true
                      }
                    },
                    attempts: {
                      select: {
                        id: true,
                        status: true,
                        startedAt: true,
                        completedAt: true,
                        attemptScore: true,
                        summaryFeedback: true,
                        metaData: true
                      },
                      orderBy: { createdAt: "desc" },
                      take: 3
                    }
                  }
                }
              }
            }
          }
        });

        if (!candidate) {
          return reply.status(404).send({ error: "Candidate not found" });
        }

        const offerStage = candidate.candidateProgress?.stageProgressItems?.[0] || null;

        return reply.status(200).send({
          success: true,
          offerStage: offerStage,
          attempts: offerStage?.attempts || [],
          candidate: {
            id: candidate.id,
            firstName: candidate.firstName,
            lastName: candidate.lastName,
            email: candidate.email,
            stageStatus: candidate.stageStatus
          }
        });

      } catch (error) {
        console.error("Error getting offer status:", error);
        return reply.status(500).send({ 
          error: "Failed to get offer status"
        });
      }
    }
  );
}

export default offerRoutes;