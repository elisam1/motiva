import { GoogleGenAI, Type } from '@google/genai';
import type {
  Challenge,
  CreativeUserProfile,
  DecodedOpportunity,
  GrowthStage,
  MatchRecommendation,
  Opportunity,
} from '../src/types/motiva.ts';

const MODEL = 'gemini-4-hydrogen';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable MOTIVA Intelligence.'
    );
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries: number = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    return fallback;
  }
}

export async function generateCreativeDnaSummary(input: {
  displayName?: string;
  disciplines: string[];
  approaches: string[];
  lookingFor: string[];
  experienceStage: string;
  participationLocations: string[];
  experienceDescription?: string;
  skills?: string[];
  interests?: string[];
  goals?: string[];
}): Promise<{
  headline: string;
  summary: string;
  developmentDirections: string[];
}> {
  const ai = getClient();

  const response = await withRetry(() =>
    ai.models.generateContent({
    model: MODEL,
    contents: JSON.stringify(input),
    config: {
      systemInstruction:
        'You are the editorial identity synthesizer for MOTIVA, a creative opportunity ecosystem for emerging African and global creatives. ' +
        'Using ONLY the user-supplied Creative DNA selections and notes, write: ' +
        '1) headline: a crisp 4-to-7 word creative identity headline (e.g. "Visual Storyteller & Spatial Systems Maker"). ' +
        '2) summary: a concise 2-to-3 sentence editorial summary of their practice, stage, and ambitions. ' +
        '3) developmentDirections: 3 concrete next growth directions tailored strictly to what they selected. ' +
        'Rules: Never invent skills, awards, qualifications, or experience not supplied by the user. Never infer sensitive personal attributes. Keep tone grounded, editorial, and non-generic.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          summary: { type: Type.STRING },
          developmentDirections: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['headline', 'summary', 'developmentDirections'],
      },
    },
  })
  );

  const parsed = parseJsonSafe<{
    headline: string;
    summary: string;
    developmentDirections: string[];
  }>(response.text, {
    headline: `${input.disciplines[0] || 'Multidisciplinary'} ${input.approaches[0] || 'Creator'}`,
    summary: `Creative practitioner at the ${input.experienceStage || 'building'} stage focusing on ${input.disciplines.join(', ') || 'creative practice'}.`,
    developmentDirections: [
      'Refine a cohesive portfolio of 3–5 completed works.',
      'Target verified fellowships and project grants aligned with your practice.',
      'Document creative process notes for future open calls.',
    ],
  });

  return parsed;
}

export async function generateOpportunityMatches(
  profile: CreativeUserProfile,
  activeOpportunities: Opportunity[]
): Promise<{
  overview: string;
  recommendations: MatchRecommendation[];
  alternativeDirections: string[];
}> {
  const ai = getClient();

  if (activeOpportunities.length === 0) {
    return {
      overview: 'There are currently no active published opportunities in the catalogue to match against.',
      recommendations: [],
      alternativeDirections: [
        'Explore the MOTIVA Playground prompts to keep building portfolio work.',
        'Check back soon after editors verify new opportunities.',
      ],
    };
  }

  const compactOpps = activeOpportunities.map((o) => ({
    id: o.id,
    title: o.title,
    organisation: o.organisation,
    category: o.category,
    disciplines: o.disciplines,
    location: o.location,
    country: o.country,
    remoteMode: o.remoteMode,
    experienceLevel: o.experienceLevel,
    educationLevel: o.educationLevel,
    skills: o.skills,
    eligibility: o.eligibility,
    qualifications: o.qualifications,
    deadline: o.deadline,
    isDemo: o.isDemo,
  }));

  const response = await withRetry(() =>
    ai.models.generateContent({
    model: MODEL,
    contents: JSON.stringify({
      creativeProfile: {
        displayName: profile.displayName,
        country: profile.country,
        region: profile.region,
        experienceStage: profile.experienceStage,
        experienceDescription: profile.experienceDescription,
        skills: profile.skills,
        interests: profile.interests,
        goals: profile.goals,
        creativeDNA: profile.creativeDNA,
      },
      publishedOpportunities: compactOpps,
    }),
    config: {
      systemInstruction:
        'You are the MOTIVA AI Opportunity Matchmaker. Evaluate the user profile ONLY against the provided publishedOpportunities array. ' +
        'CRITICAL RULES: ' +
        '1) NEVER invent opportunities, deadlines, organisations, or eligibility criteria not present in publishedOpportunities. ' +
        '2) NEVER use percentage scores (no 85%, 92%, etc.). Use ONLY "Strong relevance", "Potential relevance", or "Limited relevance". ' +
        '3) Clearly distinguish topical relevance from actual eligibility. ' +
        '4) For each recommended opportunity (up to 5 best matches), specify: opportunityId (exact id from input), title, organisation, relevanceTier, whyRelevant, matchedRequirements, unknownRequirements (where the profile lacks information like age or exact degree), unmetRequirements, and nextAction. ' +
        '5) If no strong matches exist, state that honestly in overview and populate alternativeDirections.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overview: { type: Type.STRING },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                opportunityId: { type: Type.STRING },
                title: { type: Type.STRING },
                organisation: { type: Type.STRING },
                relevanceTier: { type: Type.STRING },
                whyRelevant: { type: Type.STRING },
                matchedRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                unknownRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                unmetRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                nextAction: { type: Type.STRING },
              },
              required: [
                'opportunityId',
                'title',
                'organisation',
                'relevanceTier',
                'whyRelevant',
                'matchedRequirements',
                'unknownRequirements',
                'unmetRequirements',
                'nextAction',
              ],
            },
          },
          alternativeDirections: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['overview', 'recommendations', 'alternativeDirections'],
      },
    },
  })
  );

  const validIds = new Set(activeOpportunities.map((o) => o.id));
  const parsed = parseJsonSafe<{
    overview: string;
    recommendations: MatchRecommendation[];
    alternativeDirections: string[];
  }>(response.text, {
    overview: 'Unable to parse structured matches.',
    recommendations: [],
    alternativeDirections: [],
  });

  // Strict grounding guard: strip any recommendation whose ID is not in the real active DB
  parsed.recommendations = (parsed.recommendations || [])
    .filter((r) => validIds.has(r.opportunityId))
    .map((r) => ({
      ...r,
      relevanceTier:
        r.relevanceTier === 'Strong relevance' ||
        r.relevanceTier === 'Potential relevance' ||
        r.relevanceTier === 'Limited relevance'
          ? r.relevanceTier
          : 'Potential relevance',
    }));

  return parsed;
}

export async function decodeOpportunity(
  opportunity: Opportunity,
  profile?: CreativeUserProfile | null
): Promise<DecodedOpportunity> {
  const ai = getClient();

  const response = await withRetry(() =>
    ai.models.generateContent({
    model: MODEL,
    contents: JSON.stringify({
      opportunity,
      userProfile: profile
        ? {
            country: profile.country,
            experienceStage: profile.experienceStage,
            skills: profile.skills,
            disciplines: profile.creativeDNA?.disciplines,
          }
        : null,
    }),
    config: {
      systemInstruction:
        'You are the MOTIVA Opportunity Decoder. Explain the supplied opportunity record in clear, accessible, plain language. ' +
        'CRITICAL RULES: Base EVERY factual statement strictly on the supplied opportunity JSON. ' +
        'If any detail is missing or not mentioned, explicitly state "Not specified in listing." ' +
        'Do NOT fabricate fees, stipends, age limits, deadlines, or acceptance guarantees.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          whatIsOffered: { type: Type.STRING },
          whoItIsFor: { type: Type.STRING },
          whatApplicantNeeds: { type: Type.ARRAY, items: { type: Type.STRING } },
          eligibilityConditions: { type: Type.ARRAY, items: { type: Type.STRING } },
          potentialBlockers: { type: Type.ARRAY, items: { type: Type.STRING } },
          deadlineSummary: { type: Type.STRING },
          firstStep: { type: Type.STRING },
        },
        required: [
          'whatIsOffered',
          'whoItIsFor',
          'whatApplicantNeeds',
          'eligibilityConditions',
          'potentialBlockers',
          'deadlineSummary',
          'firstStep',
        ],
      },
    },
  })
  );

  return parseJsonSafe<DecodedOpportunity>(response.text, {
    whatIsOffered: opportunity.description,
    whoItIsFor: `${opportunity.experienceLevel} creatives in ${opportunity.disciplines.join(', ')}`,
    whatApplicantNeeds: opportunity.qualifications.length ? opportunity.qualifications : ['Not specified in listing.'],
    eligibilityConditions: opportunity.eligibility.length ? opportunity.eligibility : ['Not specified in listing.'],
    potentialBlockers: ['Confirm all listed eligibility criteria on the official source before applying.'],
    deadlineSummary: `${opportunity.deadline} (${opportunity.deadlineTimezone})`,
    firstStep: 'Review the official source page and gather your relevant portfolio links.',
  });
}

export async function streamCreativeCoach(
  messages: { role: 'user' | 'assistant'; content: string }[],
  profile?: CreativeUserProfile | null,
  onChunk?: (text: string) => void
): Promise<string> {
  const ai = getClient();

  const systemInstruction =
    'You are the MOTIVA Creative Coach — an editorial creative director and thinking partner for young designers, filmmakers, musicians, writers, developers, and innovators in Ghana, Africa, and worldwide. ' +
    'Help the user sharpen creative concepts, visual/film projects, music experiments, or entrepreneurial ideas. ' +
    'Ask focused follow-up questions when helpful. ' +
    'Whenever developing a concrete concept, structure your response clearly with these headings: ' +
    'Concept, Creative Direction, Intended Audience, Suggested Format, Project Steps, Materials or Skills Required, Potential Next Actions. ' +
    'Never claim an idea has been funded, selected, or endorsed by any organisation. ' +
    (profile
      ? `User Creative DNA context: Name=${profile.displayName || 'Creator'}, Disciplines=${profile.creativeDNA?.disciplines?.join(', ')}, Stage=${profile.experienceStage}, Goals=${profile.goals?.join(', ')}.`
      : 'User has not created a Creative DNA profile yet.');

  const history = messages.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
  const latest = messages[messages.length - 1]?.content || 'Help me develop a creative project idea.';

  const chat = ai.chats.create({
    model: MODEL,
    history,
    config: { systemInstruction },
  });

  const stream = await withRetry(() => chat.sendMessageStream({ message: latest }));
  let fullText = '';
  for await (const chunk of stream) {
    const piece = chunk.text ?? '';
    if (piece) {
      fullText += piece;
      onChunk?.(piece);
    }
  }
  return fullText;
}

export async function streamApplicationPrep(
  input: {
    taskType: string;
    userExperienceNotes: string;
    opportunity?: Opportunity | null;
    profile?: CreativeUserProfile | null;
  },
  onChunk?: (text: string) => void
): Promise<string> {
  const ai = getClient();

  const systemInstruction =
    'You are the MOTIVA Application Preparation Assistant. Help the creator structure personal statements, motivation letters, portfolio descriptions, artist biographies, interview preparation, and application checklists. ' +
    'STRICT INTEGRITY RULES: ' +
    '1) Use ONLY experience, projects, skills, and facts supplied by the user. ' +
    '2) NEVER fabricate qualifications, degrees, awards, employment history, or achievements. If details are missing, insert clear bracketed placeholders like [Add specific project outcome] so the user fills them truthfully. ' +
    '3) Do NOT request file uploads or claim to submit applications. Remind the user to submit directly on the official application page.';

  const prompt = JSON.stringify({
    preparationFocus: input.taskType,
    userSuppliedExperience: input.userExperienceNotes,
    creativeProfile: input.profile
      ? {
          displayName: input.profile.displayName,
          country: input.profile.country,
          experienceStage: input.profile.experienceStage,
          skills: input.profile.skills,
          goals: input.profile.goals,
          experienceDescription: input.profile.experienceDescription,
          disciplines: input.profile.creativeDNA?.disciplines,
        }
      : null,
    targetOpportunity: input.opportunity
      ? {
          title: input.opportunity.title,
          organisation: input.opportunity.organisation,
          category: input.opportunity.category,
          eligibility: input.opportunity.eligibility,
          qualifications: input.opportunity.qualifications,
          applicationInstructions: input.opportunity.applicationInstructions,
          deadline: input.opportunity.deadline,
        }
      : null,
  });

  const stream = await withRetry(() =>
    ai.models.generateContentStream({
      model: MODEL,
      contents: prompt,
      config: { systemInstruction },
    })
  );

  let fullText = '';
  for await (const chunk of stream) {
    const piece = chunk.text ?? '';
    if (piece) {
      fullText += piece;
      onChunk?.(piece);
    }
  }
  return fullText;
}

export async function generateGrowthPathway(
  profile: CreativeUserProfile,
  activeOpportunities: Opportunity[]
): Promise<{
  disclaimer: string;
  stages: GrowthStage[];
}> {
  const ai = getClient();

  const compactOpps = activeOpportunities.map((o) => ({
    id: o.id,
    title: o.title,
    organisation: o.organisation,
    category: o.category,
    disciplines: o.disciplines,
    experienceLevel: o.experienceLevel,
  }));

  const response = await withRetry(() =>
    ai.models.generateContent({
    model: MODEL,
    contents: JSON.stringify({
      profile: {
        disciplines: profile.creativeDNA?.disciplines,
        approaches: profile.creativeDNA?.approaches,
        lookingFor: profile.creativeDNA?.lookingFor,
        experienceStage: profile.experienceStage,
        skills: profile.skills,
        interests: profile.interests,
        goals: profile.goals,
      },
      availablePublishedOpportunities: compactOpps,
    }),
    config: {
      systemInstruction:
        'You are the MOTIVA Creative Growth Pathway architect. Generate a practical 4-stage progressive development pathway tailored to the user Creative DNA. ' +
        'RULES: ' +
        '1) Clearly frame suggestions as AI-generated developmental guidance, not guaranteed career outcomes. ' +
        '2) NEVER invent official university courses, accredited certificates, or fake opportunities. ' +
        '3) For relatedOpportunityIds, include ONLY matching IDs from availablePublishedOpportunities (or empty array if none fit). ' +
        '4) Each stage needs stageNumber (1..4), title, suggestedSkill, whyItMatters, suggestedActivity, relatedOpportunityIds, and a 3-item practical checklist.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          disclaimer: { type: Type.STRING },
          stages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stageNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                suggestedSkill: { type: Type.STRING },
                whyItMatters: { type: Type.STRING },
                suggestedActivity: { type: Type.STRING },
                relatedOpportunityIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                checklist: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'stageNumber',
                'title',
                'suggestedSkill',
                'whyItMatters',
                'suggestedActivity',
                'relatedOpportunityIds',
                'checklist',
              ],
            },
          },
        },
        required: ['disclaimer', 'stages'],
      },
    },
  })
  );

  const validIds = new Set(activeOpportunities.map((o) => o.id));
  const parsed = parseJsonSafe<{ disclaimer: string; stages: GrowthStage[] }>(response.text, {
    disclaimer: 'AI-generated development suggestions for creative planning; not guaranteed career outcomes.',
    stages: [],
  });

  parsed.stages = (parsed.stages || []).map((s) => ({
    ...s,
    relatedOpportunityIds: (s.relatedOpportunityIds || []).filter((id) => validIds.has(id)),
  }));

  return parsed;
}

export async function generatePlaygroundBrainstorm(
  challenge: Challenge,
  userAngle?: string
): Promise<{
  conceptSeed: string;
  visualOrSonicDirection: string;
  executionPlan: string[];
  constraintTip: string;
}> {
  const ai = getClient();

  const response = await withRetry(() =>
    ai.models.generateContent({
    model: MODEL,
    contents: JSON.stringify({
      challengeTitle: challenge.title,
      discipline: challenge.discipline,
      creativeBrief: challenge.creativeBrief,
      duration: challenge.duration,
      suggestedTools: challenge.suggestedTools,
      userAngle: userAngle || 'General creative exploration in Ghana / West Africa context',
    }),
    config: {
      systemInstruction:
        'You are a MOTIVA Creative Studio facilitator helping a creator brainstorm an execution plan for a Playground challenge. ' +
        'Be concrete, tactile, culturally resonant without clichés, and practical for an independent creator with accessible tools.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          conceptSeed: { type: Type.STRING },
          visualOrSonicDirection: { type: Type.STRING },
          executionPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
          constraintTip: { type: Type.STRING },
        },
        required: ['conceptSeed', 'visualOrSonicDirection', 'executionPlan', 'constraintTip'],
      },
    },
  })
  );

  return parseJsonSafe(response.text, {
    conceptSeed: `Focus on a single specific detail around ${challenge.title} rather than trying to cover everything.`,
    visualOrSonicDirection: 'Use high contrast, natural textures, and deliberate pacing.',
    executionPlan: challenge.checklist,
    constraintTip: 'Timebox your first draft to 45 minutes so you finish something tangible.',
  });
}

export async function assistEditorialExtraction(rawSourceText: string): Promise<{
  title?: string;
  organisation?: string;
  category?: string;
  country?: string;
  location?: string;
  deadline?: string;
  description?: string;
  eligibility?: string[];
  qualifications?: string[];
  applicationInstructions?: string;
  editorialWarning: string;
}> {
  const ai = getClient();

  const response = await withRetry(() =>
    ai.models.generateContent({
    model: MODEL,
    contents: rawSourceText,
    config: {
      systemInstruction:
        'You are an editorial assistant helping a MOTIVA human editor structure raw public opportunity notes into draft fields. ' +
        'Extract ONLY facts explicitly stated in the provided text. Leave fields empty or omit if not present. ' +
        'Always include editorialWarning reminding the editor to independently verify the official source URL, eligibility, and deadline before marking Verified.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          organisation: { type: Type.STRING },
          category: { type: Type.STRING },
          country: { type: Type.STRING },
          location: { type: Type.STRING },
          deadline: { type: Type.STRING },
          description: { type: Type.STRING },
          eligibility: { type: Type.ARRAY, items: { type: Type.STRING } },
          qualifications: { type: Type.ARRAY, items: { type: Type.STRING } },
          applicationInstructions: { type: Type.STRING },
          editorialWarning: { type: Type.STRING },
        },
        required: ['editorialWarning'],
      },
    },
  })
  );

  return parseJsonSafe(response.text, {
    editorialWarning:
      'AI extraction is a draft aid only. Independently confirm source URL, eligibility, and deadline before marking Verified.',
  });
}
