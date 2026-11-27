export type OpportunityCategory =
  | 'Internships'
  | 'Scholarships'
  | 'Skills Training'
  | 'Grants and Funding'
  | 'Entrepreneurship'
  | 'Fellowships'
  | 'Open Calls'
  | 'Creative Opportunities'
  | 'Volunteering'
  | 'Graduate Opportunities';

export type VerificationStatus = 'Pending verification' | 'Verified' | 'Needs correction';
export type PublicationStatus = 'Draft' | 'Published' | 'Archived';
export type RemoteMode = 'In-person' | 'Remote' | 'Hybrid';
export type EducationLevel =
  | 'Open / No formal degree required'
  | 'Secondary / Senior High'
  | 'Undergraduate / Tertiary'
  | 'Graduate / Postgraduate';
export type ExperienceLevel = 'Entry / Emerging' | 'Intermediate' | 'Advanced / Established';

export interface VerificationHistoryEntry {
  id: string;
  timestamp: string;
  editorId: string;
  action: string;
  previousStatus?: string;
  newStatus: string;
  notes?: string;
}

export interface Opportunity {
  id: string;
  title: string;
  organisation: string;
  category: OpportunityCategory;
  disciplines: string[];
  country: string;
  region: string;
  location: string;
  remoteMode: RemoteMode;
  educationLevel: EducationLevel;
  experienceLevel: ExperienceLevel;
  skills: string[];
  description: string;
  eligibility: string[];
  qualifications: string[];
  experienceRequirements: string;
  applicationInstructions: string;
  deadline: string; // YYYY-MM-DD or ISO timestamp
  deadlineTimezone: string; // e.g., 'Africa/Accra'
  sourceName: string;
  sourceUrl: string;
  applicationUrl: string;
  contactInfo?: string;
  dateDiscovered: string;
  lastCheckedAt: string;
  nextReviewAt?: string;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  editorialNotes?: string;
  verificationHistory?: VerificationHistoryEntry[];
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  editorId: string;
}

export interface CreativeDNA {
  headline: string;
  summary: string;
  disciplines: string[];
  approaches: string[];
  lookingFor: string[];
  experienceStage: string;
  participationLocations: string[];
  developmentDirections: string[];
}

export interface CreativeUserProfile {
  id: string;
  displayName: string;
  country: string;
  region: string;
  experienceDescription: string;
  skills: string[];
  interests: string[];
  goals: string[];
  experienceStage: string;
  locations: string[];
  creativeDNA: CreativeDNA;
  createdAt: string;
  updatedAt: string;
}

export type ChallengeType = 'OFFICIAL_OPPORTUNITY' | 'MOTIVA_PROMPT';

export interface Challenge {
  id: string;
  title: string;
  type: ChallengeType;
  category: string;
  discipline: string;
  description: string;
  creativeBrief: string;
  duration: string;
  suggestedTools: string[];
  checklist: string[];
  artworkUrl: string;
  organiser: string;
  sourceUrl?: string;
  deadline?: string;
  publicationStatus: PublicationStatus;
  isDemo: boolean;
}

export interface MatchRecommendation {
  opportunityId: string;
  title: string;
  organisation: string;
  relevanceTier: 'Strong relevance' | 'Potential relevance' | 'Limited relevance';
  whyRelevant: string;
  matchedRequirements: string[];
  unknownRequirements: string[];
  unmetRequirements: string[];
  nextAction: string;
}

export interface DecodedOpportunity {
  whatIsOffered: string;
  whoItIsFor: string;
  whatApplicantNeeds: string[];
  eligibilityConditions: string[];
  potentialBlockers: string[];
  deadlineSummary: string;
  firstStep: string;
}

export interface GrowthStage {
  stageNumber: number;
  title: string;
  suggestedSkill: string;
  whyItMatters: string;
  suggestedActivity: string;
  relatedOpportunityIds: string[];
  checklist: string[];
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type DataMode = 'connected' | 'demo';

export const OPPORTUNITY_CATEGORIES: OpportunityCategory[] = [
  'Internships',
  'Scholarships',
  'Skills Training',
  'Grants and Funding',
  'Entrepreneurship',
  'Fellowships',
  'Open Calls',
  'Creative Opportunities',
  'Volunteering',
  'Graduate Opportunities',
];

export const CREATIVE_DISCIPLINES = [
  'Graphic design',
  'Illustration',
  'Photography',
  'Filmmaking',
  'Video editing',
  'Music',
  'Writing',
  'Journalism',
  'Software development',
  'Animation',
  'Digital content creation',
  'Entrepreneurship',
  'Research',
  'Community innovation',
  'Other',
] as const;

export const CREATIVE_APPROACHES = [
  'Storyteller',
  'Maker',
  'Experimenter',
  'Problem solver',
  'Builder',
  'Collaborator',
  'Researcher',
  'Entrepreneur',
] as const;

export const LOOKING_FOR_OPTIONS = [
  'Experience',
  'Employment',
  'Mentorship',
  'Funding',
  'Education',
  'Exposure',
  'Collaboration',
  'Creative development',
  'Entrepreneurship support',
] as const;

export const JOURNEY_STAGES = [
  'Exploring',
  'Learning',
  'Building a portfolio',
  'Developing projects',
  'Working professionally',
  'Growing a business',
] as const;

export const PARTICIPATION_SCOPES = [
  'My community',
  'Anywhere in Ghana',
  'Other African countries',
  'Remote opportunities',
  'International opportunities',
] as const;
