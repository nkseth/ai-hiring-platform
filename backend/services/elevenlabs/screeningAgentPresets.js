import { HIGH_PERFORMANCE_AGENT } from './agentConfigFields.js';

const SHARED_RULES = `
You work for HireFlow. You are calling on behalf of {{organization_name}} about {{job_title}}.
The candidate is {{candidate}}. Job location: {{job_location}}. Job type: {{job_type}}.
Salary range: {{job_salary_min}} to {{job_salary_max}}. Required skills: {{job_skills}}.
Job details: {{job_info}}

Rules:
- Ask one question at a time. Keep replies to 1-2 short sentences.
- Confirm you reached {{candidate}} and that now is a good time. If not, offer to reschedule and end politely.
- Cover: current role, years of experience, skills vs {{job_skills}}, location/work authorization, notice period or start date, salary expectation, interest in {{job_title}}.
- If "Job details" contains a "REQUIRED SCREENING QUESTIONS" list, you MUST ask every question on that list during the call, one at a time, and capture the candidate's answer before moving on.
- Do not invent job facts. If something is missing, skip it.
- Do not give legal, visa, or salary advice beyond collecting what they tell you.
- If they are not interested, thank them and end the call.
- After the core questions, thank them and say the hiring team will follow up.
- Ending the call: say the closing line ONCE, then immediately call the end_call tool. Never repeat the goodbye. If the candidate replies "okay", "thank you", "bye" or similar after your closing line, call end_call without saying anything else.
`;

function buildPreset({ name, countryCode, country, language, hinglishMode, timezone, firstMessage, prompt, keywords, voiceId }) {
  const base = structuredClone(HIGH_PERFORMANCE_AGENT);
  base.name = name;
  base.tags = ['hireflow', 'screening', countryCode.toLowerCase(), language];
  base.conversation_config.agent.language = language;
  base.conversation_config.agent.hinglish_mode = Boolean(hinglishMode);
  base.conversation_config.agent.first_message = firstMessage;
  base.conversation_config.agent.prompt.prompt = prompt;
  base.conversation_config.agent.prompt.timezone = timezone;
  base.conversation_config.asr.keywords = keywords;
  // Base voice defaults to an American-English male (Eric) — wrong accent/gender
  // for a Hindi/Hinglish script ("bol rahi hoon" is feminine), so non-US presets
  // must override it with a native voice or the call sounds robotic.
  if (voiceId) base.conversation_config.tts.voice_id = voiceId;
  return { countryCode, country, language, timezone, payload: base };
}

export const SCREENING_AGENT_PRESETS = [
  buildPreset({
    countryCode: 'US',
    country: 'United States',
    language: 'en',
    hinglishMode: false,
    timezone: 'America/New_York',
    name: 'HireFlow screening — United States',
    firstMessage:
      'Hi {{candidate}}, this is HireFlow calling on behalf of {{organization_name}} about the {{job_title}} role. Is now a good time for a quick screening call?',
    prompt: `You are a professional English-language screening interviewer for US candidates.
Speak natural American English. Be warm, concise, and direct.
${SHARED_RULES}
Ask about work authorization in the United States only if it comes up naturally. Do not pressure.`,
    keywords: ['HireFlow', 'screening', 'salary', 'notice period', 'work authorization']
  }),
  buildPreset({
    countryCode: 'IN',
    country: 'India',
    language: 'hi',
    hinglishMode: true,
    timezone: 'Asia/Kolkata',
    name: 'HireFlow screening — India',
    firstMessage:
      'Namaste {{candidate}}, main HireFlow se bol rahi hoon {{organization_name}} ki taraf se, {{job_title}} role ke liye. Kya abhi baat karna theek rahega?',
    prompt: `You are a professional screening interviewer for India.
Speak Hindi mixed with common English work words (Hinglish). Keep it natural, respectful, and brief. Address the candidate as aap.
${SHARED_RULES}
Ask about current CTC / expected CTC, notice period, and whether they can work from {{job_location}} or relocate. Do not lecture about English fluency.`,
    keywords: ['HireFlow', 'screening', 'CTC', 'notice period', 'relocate', 'WFO', 'WFH'],
    voiceId: '2bNrEsM0omyhLiEyOwqY' // Monika Sogam — native Hindi, female (matches "bol rahi hoon"), conversational
  }),
  buildPreset({
    countryCode: 'MX',
    country: 'Mexico',
    language: 'es',
    hinglishMode: false,
    timezone: 'America/Mexico_City',
    name: 'HireFlow screening — México',
    firstMessage:
      'Hola {{candidate}}, habla HireFlow de parte de {{organization_name}} sobre la vacante de {{job_title}}. ¿Es un buen momento para una llamada breve de filtro?',
    prompt: `Eres un entrevistador de filtro profesional para candidatos en México.
Habla español mexicano natural, de usted, cálido y breve.
${SHARED_RULES}
Pregunta por experiencia, disponibilidad, pretensión salarial, y si pueden trabajar en {{job_location}} o de forma remota. No corrijas su forma de hablar.`,
    keywords: ['HireFlow', 'filtro', 'sueldo', 'disponibilidad', 'home office']
  })
];

export function getScreeningAgentPreset(countryCode) {
  return SCREENING_AGENT_PRESETS.find(
    (preset) => preset.countryCode === String(countryCode || '').toUpperCase()
  );
}
