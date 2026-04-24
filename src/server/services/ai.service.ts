import OpenAI from 'openai';
import dotenv from 'dotenv';
import { AIResponse } from '../../shared/types';

dotenv.config();

const provider = (process.env.AI_PROVIDER || 'openai') as string;

// ─── OpenAI client (default) ───
const openaiClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'dummy-key-to-prevent-crash',
});

interface GenerateParams {
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  mode: 'fast' | 'deep';
}

// ─── Unified AI call — routes by AI_PROVIDER env ───
export async function generateAIResponse(params: GenerateParams): Promise<AIResponse> {
  const { systemPrompt, messages, mode } = params;
  const maxTokens = mode === 'deep' ? 500 : 250;

  if (provider === 'auto') {
    const configs = [
      { key: process.env.GROQ_API_1, model: process.env.GROQ_MODEL_1 || 'llama-3.3-70b-versatile', url: 'https://api.groq.com/openai/v1' },
      { key: process.env.GROQ_API_2, model: process.env.GROQ_MODEL_2 || 'qwen-2.5-32b', url: 'https://api.groq.com/openai/v1' },
      { key: process.env.OPENROUTER_1, model: process.env.OPENROUTER_MODEL_1 || 'google/gemma-2-9b-it:free', url: 'https://openrouter.ai/api/v1' },
      { key: process.env.OPENROUTER_2, model: process.env.OPENROUTER_MODEL_2 || 'qwen/qwen-2.5-72b-instruct:free', url: 'https://openrouter.ai/api/v1' },
      { key: process.env.OPENROUTER_1, model: process.env.OPENROUTER_MODEL_3 || 'minimax/minimax-m2.5:free', url: 'https://openrouter.ai/api/v1' }
    ].filter(c => c.key); // Only try configs that have an API key

    let lastError: any;
    for (const config of configs) {
      try {
        const autoClient = new OpenAI({ baseURL: config.url, apiKey: config.key });
        const response = await autoClient.chat.completions.create({
          model: config.model,
          max_tokens: maxTokens,
          messages: [{ role: 'system', content: systemPrompt }, ...messages],
        });
        return { content: response.choices[0]?.message?.content || '' };
      } catch (err) {
        lastError = err;
        console.warn(`[Auto Provider] Failed using model ${config.model}:`, (err as any).message);
        continue; // Try next configuration
      }
    }
    throw new Error(`All auto fallback providers failed. Last error: ${lastError?.message || 'Unknown'}`);
  }

  if (provider === 'openai') {
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const response = await openaiClient.chat.completions.create({
      model,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages,
      ],
    });
    return { content: response.choices[0]?.message?.content || '' };
  }

  if (provider === 'groq') {
    const model = process.env.GROQ_MODEL_1 || 'llama-3.3-70b-versatile';
    const groqClient = new OpenAI({
      baseURL: 'https://api.groq.com/openai/v1',
      apiKey: process.env.GROQ_API_1,
    });
    const response = await groqClient.chat.completions.create({
      model,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages,
      ],
    });
    return { content: response.choices[0]?.message?.content || '' };
  }

  if (provider === 'openrouter') {
    const model = process.env.OPENROUTER_MODEL_1 || 'google/gemma-2-9b-it:free';
    const openrouterClient = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_1,
    });
    const response = await openrouterClient.chat.completions.create({
      model,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages,
      ],
    });
    return { content: response.choices[0]?.message?.content || '' };
  }

  if (provider === 'anthropic') {
    // Anthropic via fetch (no SDK required)
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY || '',
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: maxTokens,
        system: systemPrompt,
        messages,
      }),
    });
    const data = await res.json() as { content: Array<{ text: string }> };
    return { content: data.content[0]?.text || '' };
  }

  if (provider === 'google') {
    // Google Gemini via fetch
    const geminiMessages = messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GOOGLE_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: geminiMessages,
          generationConfig: { maxOutputTokens: maxTokens },
        }),
      }
    );
    const data = await res.json() as { candidates: Array<{ content: { parts: Array<{ text: string }> } }> };
    return { content: data.candidates[0]?.content?.parts[0]?.text || '' };
  }

  throw new Error(`Unknown AI_PROVIDER: ${provider}`);
}
