'use strict';

import { sendTemplatedEmail } from '../../services/communication/emailQueue.js';
import { renderTemplateContent, validateVariables, htmlToText, extractVariables } from '../../services/communication/templateRenderer.js';
import {
  getEmailTemplatesSchema,
  getEmailTemplateByIdSchema,
  createEmailTemplateSchema,
  updateEmailTemplateSchema,
  deleteEmailTemplateSchema,
  sendTemplatedEmailSchema,
  previewTemplateSchema,
  getEmailSettingsSchema,
  updateEmailSettingsSchema,
  getEmailCategoriesSchema
} from './schema.js';
import { getEmailSettings, updateEmailSettings, getCategoryMetadata } from '../../services/communication/emailSettingsService.js';
import { ALWAYS_ENABLED_CATEGORIES } from '../../services/communication/emailTemplateCategories.js';
import { getLogger } from '../../services/logging/logger.js';

const logger = getLogger('router', 'email-templates');

async function emailTemplateRoutes(fastify, options) {

  // ── GET /settings — get org email settings ────────────────────────────────
  fastify.get('/settings', {
    schema: getEmailSettingsSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'read')]
  }, async (request, reply) => {
    try {
      const organizationId = request.user.organizationId;
      const settings = await getEmailSettings(organizationId);
      reply.send(settings);
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to fetch email settings' });
    }
  });

  // ── PUT /settings — update org email settings ─────────────────────────────
  fastify.put('/settings', {
    schema: updateEmailSettingsSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'write')]
  }, async (request, reply) => {
    try {
      const organizationId = request.user.organizationId;
      const { enabledCategories, disabledEmailTypes } = request.body;
      const settings = await updateEmailSettings(organizationId, { enabledCategories, disabledEmailTypes });
      reply.send(settings);
    } catch (error) {
      logger.error(error);
      const statusCode = error.message.includes('Invalid') ? 400 : 500;
      reply.status(statusCode).send({ error: error.message || 'Failed to update email settings' });
    }
  });

  // ── GET /categories — get all email categories with metadata ──────────────
  fastify.get('/categories', {
    schema: getEmailCategoriesSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'read')]
  }, async (request, reply) => {
    try {
      const categories = getCategoryMetadata();
      reply.send({ categories });
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to fetch email categories' });
    }
  });

  // ── GET / — list templates (org-scoped, optionally include global) ─────────
  fastify.get('/', {
    schema: getEmailTemplatesSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'read')]
  }, async (request, reply) => {
    try {
      const {
        search,
        category,
        emailType,
        includeGlobal = false,
        page = 1,
        pageSize = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = request.query;

      const organizationId = request.user.organizationId;

      // Build base filter
      const baseCondition = includeGlobal
        ? { OR: [{ organizationId }, { isGlobal: true }] }
        : { organizationId };

      const filterConditions = [baseCondition];

      if (search) {
        filterConditions.push({
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { subject: { contains: search, mode: 'insensitive' } }
          ]
        });
      }

      if (category) {
        filterConditions.push({ category });
      }

      if (emailType) {
        filterConditions.push({ emailType });
      }

      const filter = filterConditions.length === 1
        ? filterConditions[0]
        : { AND: filterConditions };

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
      reply.status(500).send({ error: 'Failed to fetch email templates' });
    }
  });

  // ── GET /:id — get single template ────────────────────────────────────────
  fastify.get('/:id', {
    schema: getEmailTemplateByIdSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'read')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      const template = await fastify.prisma.emailTemplate.findFirst({
        where: {
          id: Number(id),
          OR: [{ organizationId }, { isGlobal: true }]
        }
      });

      if (!template) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      reply.send(template);
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to fetch template' });
    }
  });

  // ── POST / — create org template ──────────────────────────────────────────
  fastify.post('/', {
    schema: createEmailTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'write')]
  }, async (request, reply) => {
    try {
      const { name, subject, htmlContent, textContent, allowedVars, category, emailType } = request.body;
      const organizationId = request.user.organizationId;
      const userId = request.user.id;

      // Prevent org users from creating templates for system-only categories
      if (category && ALWAYS_ENABLED_CATEGORIES.includes(category)) {
        return reply.status(403).send({ error: `Cannot create templates for ${category} category. These templates are managed by system administrators only.` });
      }

      // Auto-detect variables if not provided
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
          emailType: emailType || null,
          organizationId,
          createdBy: userId
        }
      });

      reply.status(201).send(newTemplate);
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to create email template' });
    }
  });

  // ── PUT /:id — update org template ────────────────────────────────────────
  fastify.put('/:id', {
    schema: updateEmailTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'write')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { name, subject, htmlContent, textContent, allowedVars, category, emailType } = request.body;
      const organizationId = request.user.organizationId;

      const existingTemplate = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), organizationId }
      });

      if (!existingTemplate) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      // Prevent org users from editing templates in system-only categories
      if (existingTemplate.category && ALWAYS_ENABLED_CATEGORIES.includes(existingTemplate.category)) {
        return reply.status(403).send({ error: `Cannot edit templates in ${existingTemplate.category} category. These templates are managed by system administrators only.` });
      }

      // Prevent changing category to a system-only category
      if (category && ALWAYS_ENABLED_CATEGORIES.includes(category)) {
        return reply.status(403).send({ error: `Cannot assign templates to ${category} category. These templates are managed by system administrators only.` });
      }

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (subject !== undefined) updateData.subject = subject;
      if (htmlContent !== undefined) updateData.htmlContent = htmlContent;
      if (category !== undefined) updateData.category = category;
      if (emailType !== undefined) updateData.emailType = emailType || null;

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
      reply.status(500).send({ error: 'Failed to update email template' });
    }
  });

  // ── DELETE /:id — delete org template ─────────────────────────────────────
  fastify.delete('/:id', {
    schema: deleteEmailTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'write')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      const existingTemplate = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), organizationId }
      });

      if (!existingTemplate) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      // Prevent org users from deleting templates in system-only categories
      if (existingTemplate.category && ALWAYS_ENABLED_CATEGORIES.includes(existingTemplate.category)) {
        return reply.status(403).send({ error: `Cannot delete templates in ${existingTemplate.category} category. These templates are managed by system administrators only.` });
      }

      if (existingTemplate.isDefault) {
        // Auto-reassign default to another template in the same category
        const replacement = await fastify.prisma.emailTemplate.findFirst({
          where: {
            organizationId,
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
      reply.status(500).send({ error: 'Failed to delete email template' });
    }
  });

  // ── POST /:id/send — send email using this template via email queue
  fastify.post('/:id/send', {
    schema: sendTemplatedEmailSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'write')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { to, variables } = request.body;
      const organizationId = request.user.organizationId;
      const userId = request.user.id;

      const result = await sendTemplatedEmail({
        recipientEmail: to,
        templateId: Number(id),
        variables,
        organizationId,
        userId
      });

      reply.send(result);
    } catch (error) {
      logger.error(error);
      const statusCode = error.message.includes('not found') ? 404 : 400;
      reply.status(statusCode).send({ error: error.message });
    }
  });

  // ── POST /:id/preview — preview rendered template ─────────────────────────
  fastify.post('/:id/preview', {
    schema: previewTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'write')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { variables = {} } = request.body;
      const organizationId = request.user.organizationId;

      const template = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), OR: [{ organizationId }, { isGlobal: true }] }
      });

      if (!template) {
        return reply.status(404).send({ error: 'Template not found' });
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
      reply.status(500).send({ error: 'Failed to preview template' });
    }
  });

  // ── POST /:id/set-default — mark template as default for its category ──────
  fastify.post('/:id/set-default', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'write')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      const template = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), organizationId }
      });

      if (!template) {
        return reply.status(404).send({ error: 'Template not found or not owned by your organization' });
      }

      if (template.isGlobal) {
        return reply.status(403).send({ error: 'Cannot modify default status of global templates. Contact an administrator.' });
      }

      // Prevent org users from modifying defaults for system-only categories
      if (template.category && ALWAYS_ENABLED_CATEGORIES.includes(template.category)) {
        return reply.status(403).send({ error: `Cannot modify default template for ${template.category} category. These templates are managed by system administrators only.` });
      }

      if (!template.category) {
        return reply.status(400).send({ error: 'Template must have a category to be set as default' });
      }

      // Use transaction to atomically unset existing default and set new one
      // Scope default by emailType if template has one, otherwise by category
      const unsetFilter = template.emailType
        ? { organizationId, emailType: template.emailType, isDefault: true, id: { not: Number(id) } }
        : { organizationId, category: template.category, emailType: null, isDefault: true, id: { not: Number(id) } };

      const updatedTemplate = await fastify.prisma.$transaction(async (tx) => {
        await tx.emailTemplate.updateMany({
          where: unsetFilter,
          data: { isDefault: false }
        });

        return tx.emailTemplate.update({
          where: { id: Number(id) },
          data: { isDefault: true }
        });
      });

      const scope = template.emailType || template.category;
      reply.send({
        message: `Template set as default for ${scope}`,
        template: updatedTemplate
      });
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to set default template' });
    }
  });

  // ── POST /:id/unset-default ────────────────────────────────────────────────
  fastify.post('/:id/unset-default', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'write')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      const template = await fastify.prisma.emailTemplate.findFirst({
        where: { id: Number(id), OR: [{ organizationId }, { isGlobal: true }] }
      });

      if (!template) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      // Only allow unsetting default on org-owned templates
      if (template.isGlobal) {
        return reply.status(403).send({ error: 'Cannot modify default status of global templates. Contact an administrator.' });
      }

      const updatedTemplate = await fastify.prisma.emailTemplate.update({
        where: { id: Number(id) },
        data: { isDefault: false }
      });

      reply.send({ message: 'Template default status removed', template: updatedTemplate });
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to unset default template' });
    }
  });

  // ── GET /category/:category/default — get default template by category ─────
  fastify.get('/category/:category/default', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'read')]
  }, async (request, reply) => {
    try {
      const { category } = request.params;
      const organizationId = request.user.organizationId;

      // Prefer org-level default, fall back to global
      let template = await fastify.prisma.emailTemplate.findFirst({
        where: { organizationId, category, isDefault: true }
      });

      if (!template) {
        template = await fastify.prisma.emailTemplate.findFirst({
          where: { isGlobal: true, category, isDefault: true }
        });
      }

      if (!template) {
        return reply.status(404).send({ error: 'No default template found for this category' });
      }

      reply.send(template);
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to get default template' });
    }
  });

  // ── GET /defaults — get all default templates (org + global) ──────────────
  fastify.get('/defaults', {
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership, fastify.requirePermission('email-templates', 'read')]
  }, async (request, reply) => {
    try {
      const organizationId = request.user.organizationId;

      const [orgDefaults, globalDefaults] = await Promise.all([
        fastify.prisma.emailTemplate.findMany({ where: { organizationId, isDefault: true } }),
        fastify.prisma.emailTemplate.findMany({ where: { isGlobal: true, isDefault: true } })
      ]);

      const categoryDefaults = {};

      for (const template of orgDefaults) {
        if (template.category) {
          categoryDefaults[template.category] = { ...template, scope: 'organization' };
        }
      }

      for (const template of globalDefaults) {
        if (template.category && !categoryDefaults[template.category]) {
          categoryDefaults[template.category] = { ...template, scope: 'global' };
        }
      }

      reply.send({ organizationDefaults: orgDefaults, globalDefaults, byCategory: categoryDefaults });
    } catch (error) {
      logger.error(error);
      reply.status(500).send({ error: 'Failed to get default templates' });
    }
  });
}

export default emailTemplateRoutes;
