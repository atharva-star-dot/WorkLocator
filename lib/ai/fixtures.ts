import type { Lang } from '../validation';
import type { PhotoAnalysisAI, VoiceJobAI, VoiceProfileAI, WorkerMatchAI } from './schemas';

export function getVoiceProfileFixture(lang: Lang = 'hi'): VoiceProfileAI {
  if (lang === 'mr') {
    return {
      name: 'रमेश शिंदे',
      trade: 'plumber',
      skills: ['pipe fitting', 'tap repair', 'bathroom leakage', 'tank installation'],
      years_experience: 9,
      area: 'Kothrud',
      availability: 'available',
      language: 'mr',
      bio_local: 'मी कोथरूड, पुण्यात ९ वर्षांपासून प्लंबिंगचे काम करतो. पाइप फिटिंग, नळ दुरुस्ती आणि लिकेजचे काम स्वच्छ व वेळेत करतो.',
      bio_en: 'I have 9 years of plumbing experience in Kothrud, Pune. I do clean and timely pipe fitting, tap repair, and leakage fixes.',
    };
  }
  if (lang === 'en') {
    return {
      name: 'Ramesh Shinde',
      trade: 'plumber',
      skills: ['pipe fitting', 'tap repair', 'bathroom leakage', 'water tank setup'],
      years_experience: 9,
      area: 'Kothrud',
      availability: 'available',
      language: 'en',
      bio_local: 'I am Ramesh Shinde with 9 years of plumbing experience in Kothrud, Pune. I specialize in neat pipe fitting, leak repair, and bathroom installations.',
      bio_en: 'I am Ramesh Shinde with 9 years of plumbing experience in Kothrud, Pune. I specialize in neat pipe fitting, leak repair, and bathroom installations.',
    };
  }
  return {
    name: 'रमेश शिंदे',
    trade: 'plumber',
    skills: ['pipe fitting', 'tap repair', 'bathroom leakage', 'tank installation'],
    years_experience: 9,
    area: 'Kothrud',
    availability: 'available',
    language: 'hi',
    bio_local: 'मैं कोथरूड, पुणे में 9 साल से प्लंबिंग का काम कर रहा हूँ। पाइप फिटिंग, नल मरम्मत और बाथरूम लीकेज का काम सफ़ाई से करता हूँ।',
    bio_en: 'I have 9 years of plumbing experience in Kothrud, Pune. I handle pipe fitting, tap repair, and bathroom leakage cleanly.',
  };
}

export function getPhotoAnalysisFixture(trade: string, lang: Lang = 'hi'): PhotoAnalysisAI {
  const byTrade: Record<string, { en: PhotoAnalysisAI; hi: PhotoAnalysisAI; mr: PhotoAnalysisAI }> = {
    plumber: {
      en: {
        title: 'Concealed CPVC Bathroom Fitting',
        category: 'Plumbing & Sanitary',
        skill_tags: ['cpvc piping', 'mixer tap', 'leak proof', 'wall fitting'],
        description: 'Cleanly aligned concealed CPVC pipe network and chrome mixer installation on tiled wall. Pressure-tested joints with neat finishing.',
        quality_note: 'Even alignment and clean sealant finish around fittings.',
      },
      hi: {
        title: 'बाथरूम सीपीवीसी पाइप और मिक्सर फिटिंग',
        category: 'प्लंबिंग व सैनिटरी',
        skill_tags: ['cpvc piping', 'mixer tap', 'leak proof', 'bathroom fitting'],
        description: 'दीवार की टाइल्स पर साफ़-सुथरी सीपीवीसी पाइप और क्रोम मिक्सर नल की फिटिंग। सभी जोड़ मज़बूत और बिना लीकेज के हैं।',
        quality_note: 'जोड़ों की सफ़ाई और नल का संरेखण बढ़िया है।',
      },
      mr: {
        title: 'बाथरूम सीपीव्हीसी पाइप व मिक्सर फिटिंग',
        category: 'प्लंबिंग व सॅनिटरी',
        skill_tags: ['cpvc piping', 'mixer tap', 'leak proof', 'bathroom fitting'],
        description: 'भिंतीवर व्यवस्थित सीपीव्हीसी पाइप आणि क्रोम मिक्सर नळ बसवलेले आहेत. सर्व सांधे गळतीमुक्त आणि मजबूत आहेत.',
        quality_note: 'नळांची सरळ रेषा आणि फिनिशिंग स्वच्छ आहे.',
      },
    },
  };

  const entry = byTrade[trade] ?? {
    en: {
      title: `Completed ${trade} work`,
      category: trade,
      skill_tags: [trade, 'finishing', 'installation', 'repair'],
      description: `Neatly completed ${trade} work showing clean surface alignment and durable finishing. Ready for everyday use.`,
      quality_note: 'Neat finish and consistent alignment.',
    },
    hi: {
      title: `पूरा किया गया ${trade} काम`,
      category: trade,
      skill_tags: [trade, 'finishing', 'installation', 'repair'],
      description: `यह ${trade} का काम सफ़ाई और मज़बूती के साथ पूरा किया गया है। सतह और फिनिशिंग संतुलित दिखती है।`,
      quality_note: 'काम की सफ़ाई और फिनिशिंग अच्छी है।',
    },
    mr: {
      title: `पूर्ण झालेले ${trade} काम`,
      category: trade,
      skill_tags: [trade, 'finishing', 'installation', 'repair'],
      description: `हे ${trade} काम नीटनेटकेपणाने आणि मजबूत फिनिशिंगसह पूर्ण केले आहे. दैनंदिन वापरासाठी टिकाऊ आहे.`,
      quality_note: 'फिनिशिंग स्वच्छ आणि व्यवस्थित आहे.',
    },
  };

  return entry[lang] ?? entry.en;
}

export interface MatchCandidateSummary {
  worker_id: string;
  name: string;
  trade: string;
  skills: string[];
  years_experience: number;
  trust_score: number;
  verified_jobs: number;
  avg_rating: number;
  distance_km?: number;
}

export function deterministicMatchScore(
  jobDescription: string,
  jobTrade: string | null | undefined,
  c: MatchCandidateSummary
): number {
  const words = jobDescription
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
  const skillText = `${c.trade} ${c.skills.join(' ')}`.toLowerCase();

  let hits = 0;
  for (const w of words) {
    if (skillText.includes(w)) hits += 1;
  }
  const tradeBoost = jobTrade && c.trade === jobTrade ? 0.5 : 0;
  const skillOverlap = Math.min(1, (words.length > 0 ? hits / Math.min(words.length, 4) : 0) + tradeBoost);
  const trustNorm = Math.min(1, Math.max(0, c.trust_score / 100));
  const proxNorm =
    typeof c.distance_km === 'number'
      ? Math.max(0, 1 - Math.min(c.distance_km, 25) / 25)
      : 0.6;
  const expNorm = Math.min(1, Math.max(0, c.years_experience / 15));

  const raw = (0.4 * skillOverlap + 0.25 * trustNorm + 0.2 * proxNorm + 0.15 * expNorm) * 100;
  return Math.round(Math.min(99, Math.max(25, raw)));
}

export function getMatchWorkersFixture(
  jobDescription: string,
  jobTrade: string | null | undefined,
  candidates: MatchCandidateSummary[],
  lang: Lang = 'en'
): WorkerMatchAI[] {
  return candidates
    .map((c) => {
      const score = deterministicMatchScore(jobDescription, jobTrade, c);
      const distPart = typeof c.distance_km === 'number' ? `${c.distance_km.toFixed(1)} km` : 'Pune';
      let reason = `${c.years_experience} yrs ${c.trade}, ${c.verified_jobs} verified jobs, ${distPart}`;
      if (lang === 'hi') {
        reason = `${c.years_experience} साल अनुभव, ${c.verified_jobs} सत्यापित काम, ${distPart}`;
      } else if (lang === 'mr') {
        reason = `${c.years_experience} वर्षे अनुभव, ${c.verified_jobs} पडताळलेली कामे, ${distPart}`;
      }
      return {
        worker_id: c.worker_id,
        score,
        reason,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

export function getVoiceJobFixture(lang: Lang = 'en'): VoiceJobAI {
  if (lang === 'hi') {
    return {
      description: 'रसोई के सिंक का पाइप लीक हो रहा है और नया मिक्सर नल लगवाना है।',
      trade: 'plumber',
      budget: 1200,
      duration: '1 दिन',
      location_text: 'Kothrud',
    };
  }
  if (lang === 'mr') {
    return {
      description: 'स्वयंपाकघरातील सिंकचा पाइप गळत आहे आणि नवीन मिक्सर नळ बसवायचा आहे.',
      trade: 'plumber',
      budget: 1200,
      duration: '१ दिवस',
      location_text: 'Kothrud',
    };
  }
  return {
    description: 'Kitchen sink pipe is leaking and need a new mixer tap fitted.',
    trade: 'plumber',
    budget: 1200,
    duration: '1 day',
    location_text: 'Kothrud',
  };
}
