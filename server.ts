import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/generate', async (req, res) => {
    try {
      const { noteText, mode, subjectName, topic } = req.body ?? {};

      if (typeof noteText !== 'string' || noteText.trim().length < 15) {
        res.status(400).json({
          error: 'Please paste at least a short paragraph of study notes (15+ characters) before generating.',
        });
        return;
      }

      if (mode !== 'flashcards' && mode !== 'quiz') {
        res.status(400).json({ error: 'Mode must be either "flashcards" or "quiz".' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error:
            'AI Quick-Generate needs a configured GEMINI_API_KEY in Settings > Secrets. You can still create flashcards and quizzes manually offline.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const contextLine = [subjectName, topic].filter(Boolean).join(' — ');
      const trimmedNotes = noteText.trim().slice(0, 8000);

      if (mode === 'flashcards') {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Create exactly 5 concise, high-yield Year 11 study flashcards based on these study notes${
            contextLine ? ` (${contextLine})` : ''
          }.\n\nNotes:\n${trimmedNotes}`,
          config: {
            systemInstruction:
              'You are a precise Year 11 high school study tutor. Generate clear question-and-answer flashcards grounded directly in the provided notes.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                cards: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      front: { type: Type.STRING, description: 'Clear prompt or question for the front of the card.' },
                      back: { type: Type.STRING, description: 'Concise, accurate answer for the back of the card.' },
                    },
                    required: ['front', 'back'],
                  },
                },
              },
              required: ['cards'],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim());
        const cards = Array.isArray(parsed.cards) ? parsed.cards.slice(0, 5) : [];
        if (cards.length === 0) {
          res.status(502).json({ error: 'AI returned an empty flashcard set. Please try again with clearer notes.' });
          return;
        }
        res.json({ mode: 'flashcards', cards });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create exactly 5 multiple-choice Year 11 revision questions based on these study notes${
          contextLine ? ` (${contextLine})` : ''
        }.\n\nNotes:\n${trimmedNotes}`,
        config: {
          systemInstruction:
            'You are a precise Year 11 high school study tutor. Each question must have 4 plausible options, a 0-based correctIndex (0-3), and a brief 1-2 sentence explanation.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const questions = Array.isArray(parsed.questions)
        ? parsed.questions.slice(0, 5).map((q: Record<string, unknown>) => {
            const opts = Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [];
            const rawIdx = typeof q.correctIndex === 'number' ? q.correctIndex : 0;
            const correctIndex = rawIdx >= 0 && rawIdx < opts.length ? rawIdx : 0;
            return {
              question: String(q.question ?? ''),
              options: opts,
              correctIndex,
              explanation: String(q.explanation ?? ''),
            };
          })
        : [];

      if (questions.length === 0) {
        res.status(502).json({ error: 'AI returned an empty quiz. Please try again with more detailed notes.' });
        return;
      }
      res.json({ mode: 'quiz', questions });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected error generating study material.';
      res.status(500).json({ error: `Could not generate study set: ${message}` });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyPulse 11 server listening on http://localhost:${PORT}`);
  });
}

startServer();
