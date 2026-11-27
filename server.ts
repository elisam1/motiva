import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  assistEditorialExtraction,
  decodeOpportunity,
  generateCreativeDnaSummary,
  generateGrowthPathway,
  generateOpportunityMatches,
  generatePlaygroundBrainstorm,
  streamApplicationPrep,
  streamCreativeCoach,
} from './server/gemini.ts';
import {
  bootstrapDemoAdminPasscode,
  createOpportunity,
  deleteOpportunity,
  getAdminAuthStatus,
  getOpportunityById,
  isFirebaseConnectedConfigured,
  listOpportunities,
  signEditorialSessionToken,
  updateOpportunity,
  validateOpportunityInput,
  verifyDemoAdminPasscode,
  verifyEditorialSessionToken,
  verifyFirebaseAdminBearer,
} from './server/store.ts';
import type { Challenge, CreativeUserProfile, Opportunity } from './src/types/motiva.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

interface AuthenticatedRequest extends Request {
  editorId?: string;
}

async function requireEditorAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Editorial authentication required.' });
    return;
  }

  if (isFirebaseConnectedConfigured()) {
    const fbResult = await verifyFirebaseAdminBearer(token);
    if (!fbResult.valid || !fbResult.email) {
      res.status(403).json({ error: 'Your account is not authorized for Editorial Desk administration.' });
      return;
    }
    req.editorId = fbResult.email;
    next();
    return;
  }

  const demoResult = verifyEditorialSessionToken(token);
  if (!demoResult.valid || !demoResult.editorId) {
    res.status(401).json({ error: 'Invalid or expired editorial session. Please sign in again.' });
    return;
  }
  req.editorId = demoResult.editorId;
  next();
}

function handleAiError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'An unexpected AI service error occurred.';
  const status = (err as { statusCode?: number; status?: number })?.statusCode ||
    (err as { status?: number })?.status ||
    500;
  res.status(typeof status === 'number' && status >= 400 && status < 600 ? status : 500).json({
    error: message,
  });
}

// Health & mode status
app.get('/api/status', (_req, res) => {
  res.json({
    ok: true,
    mode: isFirebaseConnectedConfigured() ? 'connected' : 'demo',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    timestamp: new Date().toISOString(),
  });
});

// Public Opportunities (always runs Africa/Accra automatic expiry check)
app.get('/api/opportunities', (_req, res) => {
  const result = listOpportunities({ includeUnpublished: false, includeExpired: false });
  res.json(result);
});

app.get('/api/opportunities/:id', (req, res) => {
  const opp = getOpportunityById(req.params.id);
  if (!opp || opp.publicationStatus !== 'Published') {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  res.json({ opportunity: opp, checkedAt: new Date().toISOString() });
});

// Editorial Auth Endpoints
app.get('/api/admin/auth-status', (_req, res) => {
  res.json(getAdminAuthStatus());
});

app.post('/api/admin/bootstrap', (req, res) => {
  const { passcode, editorName } = req.body as { passcode?: string; editorName?: string };
  const result = bootstrapDemoAdminPasscode(passcode || '');
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  const editorId = (editorName && editorName.trim()) || 'editorial-desk-demo';
  const token = signEditorialSessionToken(editorId);
  res.json({ token, editorId });
});

app.post('/api/admin/login', (req, res) => {
  if (isFirebaseConnectedConfigured()) {
    res.status(400).json({ error: 'Use Firebase Google Sign-In in Connected Mode.' });
    return;
  }
  const { passcode, editorName } = req.body as { passcode?: string; editorName?: string };
  if (!verifyDemoAdminPasscode(passcode || '')) {
    res.status(401).json({ error: 'Invalid editorial passcode.' });
    return;
  }
  const editorId = (editorName && editorName.trim()) || 'editorial-desk-demo';
  const token = signEditorialSessionToken(editorId);
  res.json({ token, editorId });
});

// Protected Editorial CRUD Endpoints
app.get('/api/admin/opportunities', requireEditorAuth, (_req, res) => {
  const result = listOpportunities({ includeUnpublished: true, includeExpired: true });
  res.json(result);
});

app.post('/api/admin/opportunities', requireEditorAuth, (req: AuthenticatedRequest, res) => {
  const payload = req.body as Omit<Opportunity, 'id' | 'createdAt' | 'updatedAt' | 'editorId'>;
  const validationError = validateOpportunityInput(payload);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }
  const created = createOpportunity(payload, req.editorId || 'editor');
  res.status(201).json({ opportunity: created });
});

app.put('/api/admin/opportunities/:id', requireEditorAuth, (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id);
  const { actionLabel, ...updates } = req.body as Partial<Opportunity> & { actionLabel?: string };
  if (updates.title || updates.sourceUrl || updates.applicationUrl) {
    const existing = getOpportunityById(id);
    if (!existing) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    const validationError = validateOpportunityInput({ ...existing, ...updates });
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }
  }
  const updated = updateOpportunity(id, updates, req.editorId || 'editor', actionLabel);
  if (!updated) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  res.json({ opportunity: updated });
});

app.delete('/api/admin/opportunities/:id', requireEditorAuth, (req, res) => {
  const deleted = deleteOpportunity(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  res.json({ deleted: true });
});

app.post('/api/admin/ai-extract', requireEditorAuth, async (req, res) => {
  try {
    const { rawText } = req.body as { rawText?: string };
    if (!rawText || rawText.trim().length < 20) {
      res.status(400).json({ error: 'Provide at least 20 characters of source text to extract.' });
      return;
    }
    const extracted = await assistEditorialExtraction(rawText);
    res.json(extracted);
  } catch (err) {
    handleAiError(res, err);
  }
});

// MOTIVA Gemini AI Endpoints
app.post('/api/ai/creative-dna-summary', async (req, res) => {
  try {
    const result = await generateCreativeDnaSummary(req.body);
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/matchmaker', async (req, res) => {
  try {
    const { profile } = req.body as { profile?: CreativeUserProfile };
    if (!profile) {
      res.status(400).json({ error: 'A Creative DNA profile is required for personalized matching.' });
      return;
    }
    const { opportunities } = listOpportunities({ includeUnpublished: false, includeExpired: false });
    const result = await generateOpportunityMatches(profile, opportunities);
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/decode', async (req, res) => {
  try {
    const { opportunityId, opportunity: suppliedOpp, profile } = req.body as {
      opportunityId?: string;
      opportunity?: Opportunity;
      profile?: CreativeUserProfile | null;
    };
    const opp = (opportunityId ? getOpportunityById(opportunityId) : undefined) || suppliedOpp;
    if (!opp) {
      res.status(404).json({ error: 'Opportunity record not found for decoding.' });
      return;
    }
    const decoded = await decodeOpportunity(opp, profile);
    res.json(decoded);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/coach', async (req, res) => {
  try {
    const { messages, profile } = req.body as {
      messages?: { role: 'user' | 'assistant'; content: string }[];
      profile?: CreativeUserProfile | null;
    };
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Provide at least one message to start a Creative Coach session.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    await streamCreativeCoach(messages, profile, (chunk) => {
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    });
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    if (!res.headersSent) {
      handleAiError(res, err);
    } else {
      const msg = err instanceof Error ? err.message : 'Streaming failed.';
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  }
});

app.post('/api/ai/prepare', async (req, res) => {
  try {
    const { taskType, userExperienceNotes, opportunityId, profile } = req.body as {
      taskType?: string;
      userExperienceNotes?: string;
      opportunityId?: string;
      profile?: CreativeUserProfile | null;
    };
    if (!userExperienceNotes || userExperienceNotes.trim().length < 10) {
      res.status(400).json({
        error: 'Share a few truthful notes about your experience or projects so MOTIVA never fabricates details.',
      });
      return;
    }
    const opportunity = opportunityId ? getOpportunityById(opportunityId) : undefined;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    await streamApplicationPrep(
      {
        taskType: taskType || 'Motivation letter structure',
        userExperienceNotes,
        opportunity,
        profile,
      },
      (chunk) => {
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      }
    );
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    if (!res.headersSent) {
      handleAiError(res, err);
    } else {
      const msg = err instanceof Error ? err.message : 'Streaming failed.';
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  }
});

app.post('/api/ai/growth-pathway', async (req, res) => {
  try {
    const { profile } = req.body as { profile?: CreativeUserProfile };
    if (!profile) {
      res.status(400).json({ error: 'Creative DNA profile is required to generate a growth pathway.' });
      return;
    }
    const { opportunities } = listOpportunities({ includeUnpublished: false, includeExpired: false });
    const pathway = await generateGrowthPathway(profile, opportunities);
    res.json(pathway);
  } catch (err) {
    handleAiError(res, err);
  }
});

app.post('/api/ai/playground-brainstorm', async (req, res) => {
  try {
    const { challenge, userAngle } = req.body as { challenge?: Challenge; userAngle?: string };
    if (!challenge) {
      res.status(400).json({ error: 'Challenge details are required.' });
      return;
    }
    const result = await generatePlaygroundBrainstorm(challenge, userAngle);
    res.json(result);
  } catch (err) {
    handleAiError(res, err);
  }
});

// Vite dev middleware or production static assets
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MOTIVA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MOTIVA server:', err);
  process.exit(1);
});
