import { generateJobDescriptionSchema, makeJobDescriptionSchema } from './schema.js';
import { generateObject } from 'ai';
import { openrouter, AI_MODEL } from '../../services/ai/aiService.js';

async function aiRoutes(fastify, options) {
  fastify.post('/generate-job-description',{
     preValidation: [fastify.authenticate]}, 
    async (request, reply) => {
    const { jobTitle, skills = 'relevant skills', education = 'relevant education', jobLanguage = 'English' } = request.body;

    if (!jobTitle) {
      return reply.status(400).send({ error: "Job title is required" });
    }

    try {
      const prompt = `Develop a comprehensive job description (JD) for the role of ${jobTitle}. The ideal candidate should possess expertise in ${skills} with a minimum of ${education}. Please write the job description in ${jobLanguage} language.`;
     
      const completion = await generateObject({
        model: openrouter(AI_MODEL, { structuredOutputs: true }),
        messages: [{ role: "user", content: prompt }],
        schema:makeJobDescriptionSchema,
        temperature: 0.3,
        abortSignal: AbortSignal.timeout(60_000),

      });
      
      const jobDescription = completion.object
      reply.send(jobDescription );
    } catch (error) {
      console.error(error);
      reply.status(500).send({ error: "Failed to generate job description" });
    }
  });
}

export default aiRoutes