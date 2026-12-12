import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'githubBob' });
  });

  app.post('/api/ai/review', async (req, res) => {
    try {
      const code = sanitizeText(req.body?.code, 30000);
      const filename = sanitizeText(req.body?.filename, 120) || 'untitled';
      const language = sanitizeText(req.body?.language, 40) || 'code';
      const locale = req.body?.locale === 'ar' ? 'Arabic' : 'English';

      if (!code.trim()) {
        res.status(400).json({ error: 'Code content is required for review.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Review this ${language} file (${filename}):\n\n\`\`\`${language}\n${code}\n\`\`\``,
        config: {
          systemInstruction: `You are a senior principal software engineer on githubBob. Provide a concise, structured code review in ${locale} covering: 1) Key Strengths, 2) Bugs or Security Risks, 3) Performance & Maintainability Improvements. Use clean Markdown.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ review: response.text || '' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI review failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/readme', async (req, res) => {
    try {
      const repoName = sanitizeText(req.body?.repoName, 100);
      const description = sanitizeText(req.body?.description, 400);
      const language = sanitizeText(req.body?.language, 40);
      const files = Array.isArray(req.body?.files)
        ? req.body.files.slice(0, 30).map((f: unknown) => sanitizeText(f, 120)).filter(Boolean)
        : [];
      const locale = req.body?.locale === 'ar' ? 'Arabic' : 'English';

      if (!repoName) {
        res.status(400).json({ error: 'Repository name is required.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Repository: ${repoName}\nPrimary Language: ${language || 'Mixed'}\nDescription: ${description || 'None'}\nFiles: ${files.join(', ') || 'None'}`,
        config: {
          systemInstruction: `Write a clean, production-grade README.md in ${locale} for this repository hosted on githubBob. Include project overview, key features, quick start installation, and architecture notes. Output pure Markdown without surrounding outer code fences.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ markdown: response.text || '' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'README generation failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/explain', async (req, res) => {
    try {
      const code = sanitizeText(req.body?.code, 30000);
      const filename = sanitizeText(req.body?.filename, 120) || 'file';
      const mode = req.body?.mode === 'commit' ? 'commit' : 'explain';
      const locale = req.body?.locale === 'ar' ? 'Arabic' : 'English';

      if (!code.trim()) {
        res.status(400).json({ error: 'Code content is required.' });
        return;
      }

      const ai = getGeminiClient();
      const instruction =
        mode === 'commit'
          ? `Generate a concise conventional git commit message (under 72 chars on the first line, plus optional short bullet summary) in ${locale} describing the code in ${filename}.`
          : `Explain what this code in ${filename} does clearly and concisely in ${locale}, highlighting inputs, outputs, and side effects.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: code,
        config: {
          systemInstruction: instruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ result: response.text || '' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI explanation failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/triage', async (req, res) => {
    try {
      const title = sanitizeText(req.body?.title, 180);
      const body = sanitizeText(req.body?.body, 3000);
      const locale = req.body?.locale === 'ar' ? 'Arabic' : 'English';

      if (!title.trim()) {
        res.status(400).json({ error: 'Issue title is required.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Title: ${title}\nDetails: ${body || 'No details provided.'}`,
        config: {
          systemInstruction: `Triage this software issue and respond in ${locale} using the JSON schema.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              priority: { type: Type.STRING, description: 'One of: low, medium, high' },
              labels: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '1 to 3 short lowercase labels such as bug, security, ui, performance, docs',
              },
              diagnosis: { type: Type.STRING, description: 'Short 2-sentence root cause and next debugging step' },
            },
          },
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Issue triage failed.';
      res.status(500).json({ error: message });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`githubBob server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start githubBob server:', err);
  process.exit(1);
});
