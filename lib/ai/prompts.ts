export const VOICE_PROFILE_PROMPT = `The speaker is an Indian skilled worker introducing themselves in Hindi, Marathi or English.
Extract a profile. Normalise trade to one of: plumber, electrician, mason, carpenter, painter, welder, furniture, labourer, other.
Skills in simple English. Use ONLY what was said; use null when unknown.
Write a 2-sentence first-person bio in the speaker's language and an English version.`;

export function buildPhotoAnalysisPrompt(trade: string, lang: string): string {
  const langName = lang === 'hi' ? 'Hindi' : lang === 'mr' ? 'Marathi' : 'English';
  return `Describe only what is visible in this photo of completed work by a ${trade} in India.
Return a short title, work category, skill tags in simple English, a 2-sentence description in ${langName}, and a short neutral quality note (finish, neatness). Do not invent details.`;
}

export function buildMatchWorkersPrompt(
  description: string,
  lang: string,
  candidatesJson: string
): string {
  const langName = lang === 'hi' ? 'Hindi' : lang === 'mr' ? 'Marathi' : 'English';
  return `A customer posted this job: "${description}".
Rank up to 5 best workers from these candidates (use ONLY candidate worker_id values present in the list):
${candidatesJson}
For each selected worker, return worker_id, score (0-100), and a one-line reason in ${langName}.`;
}

export const VOICE_JOB_PROMPT = `The speaker is a homeowner or contractor in India describing a repair or construction job in Hindi, Marathi or English.
Extract description (clean summary), optional trade (plumber, electrician, mason, carpenter, painter, welder, furniture, labourer, other), optional budget (integer INR), optional duration, and optional location_text. Use null when unknown.`;
