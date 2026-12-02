'use strict';

import { generateAiResponseMarkdown } from '../../services/ai/aiService.js';
import {
  getTemplatesSchema,
  getTemplateByIdSchema,
  createTemplateSchema,
  updateTemplateSchema,
  deleteTemplateSchema,
  generateJobOfferTemplateSchema
} from './schema.js'

async function templateRoutes(fastify, options) {
  // GET all templates with pagination, filtering and sorting
  fastify.get('/', {
    schema: getTemplatesSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership]
  }, async (request, reply) => {
    try {
      const {
        search,
        page = 1,
        pageSize = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = request.query;

      const organizationId = request.user.organizationId;

      // Build filter object
      const filter = {
        createdBy: Number(organizationId)
      };

      // Add search filter if provided
      if (search) {
        filter.OR = [
          { template: { contains: search, mode: 'insensitive' } },
          { other: { contains: search, mode: 'insensitive' } }
        ];
      }

      // Calculate pagination
      const skip = (parseInt(page) - 1) * parseInt(pageSize);
      const take = parseInt(pageSize);

      // Get total count for pagination
      const [templates, total] = await Promise.all([
        fastify.prisma.jobOfferTemplate.findMany({
          where: filter,
          orderBy: { [sortBy]: sortOrder.toLowerCase() },
          skip,
          take
        }),
        fastify.prisma.jobOfferTemplate.count({
          where: filter
        })
      ]);

      // Return with pagination metadata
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
      console.error(error);
      reply.status(500).send({ error: "Failed to fetch job offer templates" });
    }
  });

  // GET template by ID
  fastify.get('/:id', {
    schema: getTemplateByIdSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      const template = await fastify.prisma.jobOfferTemplate.findFirst({
        where: {
          id: Number(id),
          createdBy: Number(organizationId)
        }
      });

      if (!template) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      reply.send(template);
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to fetch template" });
    }
  });

  // CREATE new template
  fastify.post('/', {
    schema: createTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership]
  }, async (request, reply) => {
    try {
      const { template, other, name } = request.body;
      const organizationId = request.user.organizationId;

      const newTemplate = await fastify.prisma.jobOfferTemplate.create({
        data: {
          template,
          name,
          other,
          createdBy: Number(organizationId)
        }
      });

      reply.status(201).send(newTemplate);
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to create template" });
    }
  });

  // UPDATE template
  fastify.put('/:id', {
    schema: updateTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const { template, other } = request.body;
      const organizationId = request.user.organizationId;

      // Check if template exists and belongs to the organization
      const existingTemplate = await fastify.prisma.jobOfferTemplate.findFirst({
        where: {
          id: Number(id),
          createdBy: Number(organizationId)
        }
      });

      if (!existingTemplate) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      // Update the template
      const updatedTemplate = await fastify.prisma.jobOfferTemplate.update({
        where: { id: Number(id) },
        data: {
          template: template !== undefined ? template : existingTemplate.template,
          other: other !== undefined ? other : existingTemplate.other
        }
      });

      reply.send(updatedTemplate);
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to update template" });
    }
  });

  // DELETE template
  fastify.delete('/:id', {
    schema: deleteTemplateSchema,
    preValidation: [fastify.authenticate, fastify.checkOrganizationMembership]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const organizationId = request.user.organizationId;

      // Check if template exists and belongs to the organization
      const existingTemplate = await fastify.prisma.jobOfferTemplate.findFirst({
        where: {
          id: Number(id),
          createdBy: Number(organizationId)
        }
      });

      if (!existingTemplate) {
        return reply.status(404).send({ error: 'Template not found' });
      }

      // Check if template is being used by any job offers
      const jobOffersUsingTemplate = await fastify.prisma.jobOffer.count({
        where: { templateId: Number(id) }
      });

      if (jobOffersUsingTemplate > 0) {
        return reply.status(400).send({
          error: 'Cannot delete template as it is being used by job offers'
        });
      }

      // Delete the template
      await fastify.prisma.jobOfferTemplate.delete({
        where: { id: Number(id) }
      });

      reply.status(204).send();
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to delete template" });
    }
  });



  fastify.post('/generate-offer-template', {
    schema: generateJobOfferTemplateSchema,
    preValidation: [fastify.authenticate]
  }, async (request, reply) => {
    const { variables = [] } = request.body;

    try {
      const variableList = variables
        .map(v => `- {${v.name}}: ${v.description}`)
        .join('\n');

      const systemPrompt = `You are an HR AI assistant.
       Create job offer templates based on the provided variables.
       you are free to add required variables but the given variables must be used.
       \n\n${variableList}\n\n  
       The template should be comprehensive and cover all the necessary information.
       and return the template variables in between {}. if variable name has space, replace it with underscore.
       Ensure that the template includes all the necessary information
       and is easy to understand for the HR team.
        only return the template content without surrounding tags. 
        return only in this template format.
       no additional text. such as markdown code block. If you are not able to generate the template, return empty string.`;

      const response = await generateAiResponseMarkdown({
        system: systemPrompt,
        content: 'Generate comprehensive offer letter with all provided variables'
      });

      const template = response.text
        .replace(/(\{[^}]+\})/g, '$1')
        .replace(/```/g, '');

      return reply.send({ template });
    } catch (err) {
      console.error(err);
      return reply.status(500).send({ error: 'Template generation failed' });
    }
  });

  fastify.post('/generate-offer-template-html', {
    schema: generateJobOfferTemplateSchema,
    preValidation: [fastify.authenticate]
  }, async (request, reply) => {
    const { variables = [] } = request.body;

    try {
      const variableList = variables
        .map(v => `- {${v.name}}: ${v.description}`)
        .join('\n');

      const systemPrompt = `You are an HR AI assistant.
       Create job offer templates based on the provided variables.
       you are free to add required variables but the given variables must be used.
       \n\n${variableList}\n\n  
       The template should be comprehensive and cover all the necessary information.
       and return the template variables in between {}. if vairable name has space, replace it with underscore.
       The template should be easy to understand for the HR team.
       Ensure that the template includes all the necessary information
       and is easy to understand for the HR team.
       The template should be in html format.
       The template should be easy to understand for the HR team.
        only return the template. 
       no additional text. such as markdown code block. If you are not able to generate the template, return empty string.`;

      const response = await generateAiResponseMarkdown({
        system: systemPrompt,
        content: 'Generate comprehensive offer letter with all provided variables'
      });

      const template = response.text
        .replace(/(\{[^}]+\})/g, '$1')
        .replace(/```/g, '');

      return reply.send({ template });
    } catch (err) {
      console.error(err);
      return reply.status(500).send({ error: 'Template generation failed' });
    }
  });
}

export default templateRoutes;