import dotenv from 'dotenv';
dotenv.config();

import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl.trim());
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'API quota exhausted or this model requires a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'The requested AI model endpoint was not found.',
    };
  }
  return {
    status: 500,
    message: raw || 'AI request failed. Please try again.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // 1. Drawing Ideas Generator
  app.post('/api/ai/ideas', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to use the AI assistant.',
      });
      return;
    }

    const theme = typeof req.body?.theme === 'string' ? req.body.theme.trim() : '';
    const style = typeof req.body?.style === 'string' ? req.body.style.trim() : 'Painterly Concept Art';
    const mood = typeof req.body?.mood === 'string' ? req.body.mood.trim() : 'Atmospheric';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a senior art director and illustration mentor. Generate inspiring, concrete, drawable concept ideas with composition, lighting, and brush suggestions. Return valid JSON only.',
        input: `Generate 4 distinct drawing ideas. Theme: "${theme || 'open studio prompt'}". Style: "${style}". Mood: "${mood}".`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              ideas: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    concept: { type: 'string' },
                    composition: { type: 'string' },
                    lighting: { type: 'string' },
                    recommendedBrushes: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                  },
                  required: ['title', 'concept', 'composition', 'lighting', 'recommendedBrushes'],
                },
              },
            },
            required: ['ideas'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{"ideas":[]}';
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const mapped = formatApiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 2. Color Palette Suggestions
  app.post('/api/ai/palette', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to use the AI assistant.',
      });
      return;
    }

    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const harmony = typeof req.body?.harmony === 'string' ? req.body.harmony.trim() : 'balanced';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a master colorist for digital illustration. Produce curated 5-color palettes using accurate #RRGGBB hex codes with clear value contrast (dark anchor, midtones, light/accent). Return valid JSON only.',
        input: `Create 3 distinct 5-color palettes for: "${description || 'evening alpine studio'}". Harmony preference: "${harmony}".`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              palettes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    rationale: { type: 'string' },
                    colors: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          hex: { type: 'string' },
                          role: { type: 'string' },
                        },
                        required: ['hex', 'role'],
                      },
                    },
                  },
                  required: ['name', 'rationale', 'colors'],
                },
              },
            },
            required: ['palettes'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{"palettes":[]}';
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const mapped = formatApiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 3. Technique Help & Coaching
  app.post('/api/ai/technique', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to use the AI assistant.',
      });
      return;
    }

    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const imageDataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';
    if (!question) {
      res.status(400).json({ error: 'Please enter a drawing technique question.' });
      return;
    }

    try {
      const parsedImg = imageDataUrl ? parseDataUrl(imageDataUrl) : null;
      const input = parsedImg
        ? [
            { type: 'image' as const, mime_type: parsedImg.mimeType, data: parsedImg.data },
            { type: 'text' as const, text: question },
          ]
        : question;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are an expert digital painting instructor fluent in layering, blend modes, brush control, perspective, anatomy, lighting, and watercolor/oil techniques. Give concise, practical step-by-step advice tailored for a digital painting app with Pencil, Ink Pen, Dip Pen, Watercolor, Oil Paint, Acrylic, Airbrush, Smudge, and Blend Modes. Avoid markdown walls; use clean short sections and crisp bullets.',
        input,
      });

      res.json({
        answer: interaction.output_text?.trim() || 'No guidance returned.',
      });
    } catch (err) {
      const mapped = formatApiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 4. Analyze Uploaded Artwork or Current Canvas
  app.post('/api/ai/analyze', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to use the AI assistant.',
      });
      return;
    }

    const imageDataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';
    const focus = typeof req.body?.focus === 'string' ? req.body.focus.trim() : 'overall critique';
    const parsedImg = parseDataUrl(imageDataUrl);
    if (!parsedImg) {
      res.status(400).json({ error: 'Please provide a valid artwork image (PNG, JPG, or WEBP).' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a constructive, sharp fine-art & digital illustration critic. Analyze the artwork honestly based on what is actually visible (composition, value contrast, color harmony, edges/brushwork, lighting, anatomy/perspective). Never invent unseen details. Return valid JSON only.',
        input: [
          { type: 'image', mime_type: parsedImg.mimeType, data: parsedImg.data },
          { type: 'text', text: `Analyze this artwork with special focus on: ${focus}.` },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              strengths: {
                type: 'array',
                items: { type: 'string' },
              },
              improvements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    area: { type: 'string' },
                    suggestion: { type: 'string' },
                  },
                  required: ['area', 'suggestion'],
                },
              },
              suggestedColors: {
                type: 'array',
                items: { type: 'string' },
              },
              nextStep: { type: 'string' },
            },
            required: ['summary', 'strengths', 'improvements', 'suggestedColors', 'nextStep'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{}';
      res.json(JSON.parse(rawText));
    } catch (err) {
      const mapped = formatApiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 5. Generate Reference Image (real image generation model)
  app.post('/api/ai/reference-image', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to generate reference images.',
      });
      return;
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const aspectRatio =
      typeof req.body?.aspectRatio === 'string' &&
      ['1:1', '3:4', '4:3', '16:9', '9:16'].includes(req.body.aspectRatio)
        ? req.body.aspectRatio
        : '1:1';

    if (!prompt) {
      res.status(400).json({ error: 'Please describe the reference image you want to generate.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.1-flash-lite-image',
        store: false,
        input: `Clean artist study reference image, well-lit and easy to paint from, zero text or watermarks: ${prompt}`,
        response_format: {
          type: 'image',
          aspect_ratio: aspectRatio as '1:1' | '3:4' | '4:3' | '16:9' | '9:16',
        },
      });

      const img = interaction.output_image;
      if (!img?.data) {
        res.status(502).json({ error: 'Image model returned no image data. Please try a different prompt.' });
        return;
      }

      const mimeType = img.mime_type || 'image/png';
      res.json({
        dataUrl: `data:${mimeType};base64,${img.data}`,
        mimeType,
      });
    } catch (err) {
      const mapped = formatApiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MOSUNUS PAINT server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
