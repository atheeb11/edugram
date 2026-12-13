import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const EMBEDDING_MODEL = 'gemini-embedding-001';

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

export function isGeminiConfigured(): boolean {
  return getClient() !== null;
}

export async function generateGeminiText(options: {
  systemInstruction: string;
  prompt: string;
  temperature?: number;
}): Promise<{ text: string; model: string } | null> {
  const ai = getClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: options.prompt,
      config: {
        systemInstruction: options.systemInstruction,
        temperature: options.temperature ?? 0.5,
      },
    });
    const text = response.text?.trim();
    if (!text) return null;
    return { text, model: DEFAULT_MODEL };
  } catch (err) {
    console.error('[Gemini API Error]', err);
    return null;
  }
}

export async function generateGeminiJson<T>(options: {
  systemInstruction: string;
  prompt: string;
}): Promise<{ data: T; model: string } | null> {
  const ai = getClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: options.prompt,
      config: {
        systemInstruction: options.systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });
    const raw = response.text?.trim();
    if (!raw) return null;
    return { data: JSON.parse(raw) as T, model: DEFAULT_MODEL };
  } catch (err) {
    console.error('[Gemini JSON API Error]', err);
    return null;
  }
}

export async function embedGeminiText(text: string): Promise<number[] | null> {
  const ai = getClient();
  if (!ai) return null;

  try {
    const response = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: text,
    });
    const values = response.embeddings?.[0]?.values;
    return values && values.length > 0 ? values : null;
  } catch (err) {
    console.error('[Gemini Embedding Error]', err);
    return null;
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export async function analyzeGeminiImage(options: {
  base64Data: string;
  mimeType: string;
  prompt: string;
}): Promise<{ text: string; model: string } | null> {
  const ai = getClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [
        {
          inlineData: {
            data: options.base64Data,
            mimeType: options.mimeType,
          },
        },
        options.prompt,
      ],
    });
    const text = response.text?.trim();
    if (!text) return null;
    return { text, model: DEFAULT_MODEL };
  } catch (err) {
    console.error('[Gemini Vision Error]', err);
    return null;
  }
}
