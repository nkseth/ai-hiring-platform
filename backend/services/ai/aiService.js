import { createOpenAI } from '@ai-sdk/openai';
import { generateObject, generateText } from 'ai';
import { config } from '../../config/env.config.js';

// OpenRouter is OpenAI-compatible. Single shared provider/model for every AI call in the backend.
export const openrouter = createOpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: config.ai.openrouter.apiKey,
});
export const AI_MODEL = process.env.AI_MODEL || 'openai/gpt-4o-mini';
const AI_TIMEOUT_MS = 90_000; // fail fast instead of hanging a worker/request; the SDK already retries 429/5xx twice

const generateAiResponseObject = async ({ system, content, schema, model = AI_MODEL }) => {
  try {
    if (!system || !content || !schema) {
      throw new Error('Missing required parameters: system, content, or schema');
    }

    // Ensure content is properly formatted as an array of message objects
    const messages = Array.isArray(content)
      ? content
      : [{ role: "user", content: content }];

    const completion = await generateObject({
      // structuredOutputs off to allow optional fields in schema
      // (OpenAI strict mode requires ALL properties to be in 'required')
      model: openrouter(model, { structuredOutputs: false }),
      abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
      system,
      messages, // Pass the properly formatted messages array  
      schema,
      temperature: 0.3, // Lower temperature for more structured output
      mode: 'json' // Force JSON mode instead of tool calling
    });

    if (!completion || !completion.object) {
      console.error('AI Response Debug:', {
        hasCompletion: !!completion,
        completionKeys: completion ? Object.keys(completion) : [],
        rawResponse: JSON.stringify(completion, null, 2)
      });
      throw new Error('No object generated: AI response was empty or invalid');
    }

    console.log('AI object generation successful');
    return completion.object;
  } catch (error) {
    console.error('AI Response Generation Error:', {
      message: error.message,
      stack: error.stack,
      model: model
    });
    
    // Enhanced error handling with more specific error messages
    if (error.message.includes('rate limit')) {
      throw new Error('Rate limit exceeded. Please try again later.');
    } else if (error.message.includes('auth')) {
      throw new Error('Authentication error with AI service.');
    } else if (error.message.includes('schema')) {
      throw new Error(`Schema validation failed: ${error.message}`);
    } else if (error.message.includes('token')) {
      throw new Error(`Token limit exceeded: ${error.message}`);
    } else if (error.message.includes('No object generated')) {
      throw new Error(`No object generated: response did not match schema`);
    }

    // Re-throw with more detailed error message
    throw new Error(`Failed to generate AI response: ${error.message}`);
  }
}

const generateAiResponseMarkdown = async ({ system, content }) => {
  try {
    if (!system || !content) {
      throw new Error('Missing required parameters: system or content');
    }

    // Ensure content is properly formatted as an array of message objects
    const messages = Array.isArray(content)
      ? content
      : [{ role: "user", content: content }];

    const completion = await generateText({
      model: openrouter(AI_MODEL),
      abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
      system,
      messages,
      temperature: 0.7
    });

    if (!completion) {
      throw new Error('Failed to generate AI response markdown');
    }

    return {
      text: completion.text,
      // Add any additional processing or metadata here if needed
    };
  } catch (error) {
    console.error('AI Response Generation Error:', error);
    throw new Error(`Failed to generate AI response: ${error.message}`);
  }
}

export { generateAiResponseObject, generateAiResponseMarkdown }

