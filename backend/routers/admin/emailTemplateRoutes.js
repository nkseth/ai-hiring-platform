'use strict';

/**
 * Admin Email Template Routes (global templates)
 *
 * Uses fastify.checkAdmin for all routes — no RBAC plugin dependency.
 */

import { renderTemplateContent, validateVariables, htmlToText, extractVariables } from '../../services/communication/templateRenderer.js';
import {
  getGlobalEmailTemplatesSchema,
  getGlobalEmailTemplateByIdSchema,
  createGlobalEmailTemplateSchema,
  updateGlobalEmailTemplateSchema,
  deleteGlobalEmailTemplateSchema,
  previewGlobalTemplateSchema,
  getEmailCategoriesSchema
} from '../email-templates/schema.js';
import { getCategoryMetadata } from '../../services/communication/emailSettingsService.js';
import { getLogger } from '../../services/logging/logger.js';

const logger = getLogger('router', 'admin-email-templates');

async function adminEmailTemplateRoutes(fastify, options) {

  // ── GET /global/email-templates ───────────────────────────────────────────
  fastify.get('/global/email-templates', {
    schema: getGlobalEmailTemplatesSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const {
        search,
        category,
        page = 1,
        pageSize = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = request.query;

      const filter = { isGlobal: true };

      if (search) {
        filter.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { subject: { contains: search, mode: 'insensitive' } }
        ];
      }

      if (category) {
        filter.category = category;
      }

      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const take = parseInt(pageSize);

      const [templates, total] = await Promise.all([
        fastify.prisma.emailTemplate.findMany({
          where: filter,
          orderBy: { [sortBy]: sortOrder.toLowerCase() },
          skip,
          take
        }),
        fastify.prisma.emailTemplate.count({ where: filter })
      ]);

      reply.send({
        data: templates,
        pagination: {
          total,
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          totalPages: Math.ceil(total / parseInt(pageSize))
        }
      });
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to fetch global email templates' });
    }
  });

  // ── GET /global/email-templates/:id ──────────────────────────────────────
  fastify.get('/global/email-templates/:id', {
    schema: getGlobalEmailTemplateByIdSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const { id } = request.params;

      const template = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), isGlobal: true }
      });

      if (!template) {
        return reply.status(404).send({ error: 'Global template not found' });
      }

      reply.send(template);
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to fetch global template' });
    }
  });

  // ── POST /global/email-templates ─────────────────────────────────────────
  fastify.post('/global/email-templates', {
    schema: createGlobalEmailTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const { name, subject, htmlContent, textContent, allowedVars, category } = request.body;
      const userId = request.user.id;

      const detectedVars = extractVariables(subject).concat(extractVariables(htmlContent));
      const uniqueDetectedVars = [...new Set(detectedVars)];
      const finalAllowedVars = allowedVars && allowedVars.length > 0
        ? allowedVars
        : uniqueDetectedVars;

      const generatedTextContent = textContent || htmlToText(htmlContent);

      const newTemplate = await fastify.prisma.emailTemplate.create({
        data: {
          name,
          subject,
          htmlContent,
          textContent: generatedTextContent,
          allowedVars: finalAllowedVars,
          category,
          isGlobal: true,
          organizationId: null,
          createdBy: userId
        }
      });

      reply.status(201).send(newTemplate);
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to create global template' });
    }
  });

  // ── PUT /global/email-templates/:id ──────────────────────────────────────
  fastify.put('/global/email-templates/:id', {
    schema: updateGlobalEmailTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { name, subject, htmlContent, textContent, allowedVars, category } = request.body;

      const existingTemplate = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), isGlobal: true }
      });

      if (!existingTemplate) {
        return reply.status(404).send({ error: 'Global template not found' });
      }

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (subject !== undefined) updateData.subject = subject;
      if (htmlContent !== undefined) updateData.htmlContent = htmlContent;
      if (category !== undefined) updateData.category = category;

      if (allowedVars !== undefined) {
        updateData.allowedVars = allowedVars;
      } else if (subject !== undefined || htmlContent !== undefined) {
        const newSubject = subject || existingTemplate.subject;
        const newHtml = htmlContent || existingTemplate.htmlContent;
        const detectedVars = extractVariables(newSubject).concat(extractVariables(newHtml));
        updateData.allowedVars = [...new Set(detectedVars)];
      }

      if (textContent !== undefined) {
        updateData.textContent = textContent;
      } else if (htmlContent !== undefined) {
        updateData.textContent = htmlToText(htmlContent || existingTemplate.htmlContent);
      }

      const updatedTemplate = await fastify.prisma.emailTemplate.update({
        where: { id: Number(id) },
        data: updateData
      });

      reply.send(updatedTemplate);
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to update global template' });
    }
  });

  // ── DELETE /global/email-templates/:id ───────────────────────────────────
  fastify.delete('/global/email-templates/:id', {
    schema: deleteGlobalEmailTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const { id } = request.params;

      const existingTemplate = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), isGlobal: true }
      });

      if (!existingTemplate) {
        return reply.status(404).send({ error: 'Global template not found' });
      }

      if (existingTemplate.isDefault) {
        const replacement = await fastify.prisma.emailTemplate.findFirst({
          where: {
            isGlobal: true,
            category: existingTemplate.category,
            id: { not: existingTemplate.id }
          }
        });

        if (replacement) {
          await fastify.prisma.$transaction([
            fastify.prisma.emailTemplate.update({ where: { id: replacement.id }, data: { isDefault: true } }),
            fastify.prisma.emailTemplate.delete({ where: { id: Number(id) } })
          ]);
        } else {
          await fastify.prisma.emailTemplate.delete({ where: { id: Number(id) } });
        }
      } else {
        await fastify.prisma.emailTemplate.delete({ where: { id: Number(id) } });
      }

      reply.status(204).send();
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to delete global template' });
    }
  });

  // ── POST /global/email-templates/:id/preview ──────────────────────────────
  fastify.post('/global/email-templates/:id/preview', {
    schema: previewGlobalTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { variables = {} } = request.body;

      const template = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), isGlobal: true }
      });

      if (!template) {
        return reply.status(404).send({ error: 'Global template not found' });
      }

      if (template.allowedVars && template.allowedVars.length > 0) {
        const validation = validateVariables(template.allowedVars, variables);
        if (!validation.valid) {
          return reply.status(400).send({
            error: `Missing variables: ${validation.missingVars.join(', ')}`,
            allowedVars: template.allowedVars
          });
        }
      }

      const subject = renderTemplateContent(template.subject, variables);
      const htmlContent = renderTemplateContent(template.htmlContent, variables);
      const textContent = template.textContent
        ? renderTemplateContent(template.textContent, variables)
        : htmlToText(htmlContent);

      reply.send({ subject, htmlContent, textContent });
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to preview global template' });
    }
  });

  // ── POST /global/email-templates/:id/set-default ──────────────────────────
  fastify.post('/global/email-templates/:id/set-default', {
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const { id } = request.params;

      const template = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), isGlobal: true }
      });

      if (!template) {
        return reply.status(404).send({ error: 'Global template not found' });
      }

      if (!template.category) {
        return reply.status(400).send({ error: 'Template must have a category to be set as default' });
      }

      // Unset any existing default in the same global category
      await fastify.prisma.emailTemplate.updateMany({
        where: { isGlobal: true, category: template.category, isDefault: true, id: { not: Number(id) } },
        data: { isDefault: false }
      });

      const updatedTemplate = await fastify.prisma.emailTemplate.update({
        where: { id: Number(id) },
        data: { isDefault: true }
      });

      reply.send({
        message: `Global template set as default for ${template.category} category`,
        template: updatedTemplate
      });
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to set global default template' });
    }
  });

  // ── GET /global/email-categories — get all email categories with metadata ─
  fastify.get('/global/email-categories', {
    schema: getEmailCategoriesSchema,
    preValidation: [fastify.authenticate, fastify.checkAdmin]
  }, async (request, reply) => {
    try {
      const categories = getCategoryMetadata();
      reply.send({ categories });
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to fetch email categories' });
    }
  });
}

export default adminEmailTemplateRoutes;
