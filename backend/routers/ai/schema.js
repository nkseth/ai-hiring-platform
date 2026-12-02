import { z } from "zod";

const generateJobDescriptionSchema = {
  body: {
    type: 'object',
    properties: {
      jobTitle: { type: 'string' },
      skills: { type:'string' },
      education: { type:'string' },
      company_industry: { type:'string' }
    },
    required: ['jobTitle']
  },
  response: {
    200: {
      type: 'object',
      properties: {
        job_title: { type: 'string' },
        job_summary: { type: 'string' },
        preferred_qualifications: {
          type: 'array',
          items: { type: 'string' }
        },
        requirements: {
          type: 'array',
          items: { type: 'string' }
        },
        responsibilities: {
          type: 'array',
          items: { type: 'string' }
        }
      },
      required: [
        'job_title',
        'job_summary',
        'preferred_qualifications',
        'requirements',
        'responsibilities'
      ]
    }
  },
  description: 'Generate a job description using OpenAI for a given job title',
  tags: ['ai'],
  summary: 'Generate Job Description',
  security: [
    {
      bearerAuth: []
    }
  ]
};


 const makeJobDescriptionSchema = z.object({
  job_title: z.string().describe("Name of the job, e.g., Software Engineer"),
  job_title_heading: z.string().describe("the word Job Title written in specified language"),
  job_summary: z.string().describe("Summary of the job, e.g., We are looking for a software engineer to join our team."),
  job_summary_heading: z.string().describe("the word Job Summary written in specified language"),
  preferred_qualifications: z.array(z.string()).describe("An array of job description points"),
  preferred_qualifications_heading: z.string().describe("the word Preferred Qualifications written in specified language"),
  requirements: z.array(z.string()).describe("An array of job description points"),
  requirements_heading: z.string().describe("the word Requirements written in specified language"),
  responsibilities: z.array(z.string()).describe("An array of job description points"),
  responsibilities_heading: z.string().describe("the word Key Responsibilities written in specified language"),
}).describe("Object containing an array of job description points.");

export { generateJobDescriptionSchema,makeJobDescriptionSchema };