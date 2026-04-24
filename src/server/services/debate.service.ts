import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { generateAIResponse } from './ai.service';
import { Agent, Message, Verdict, SSEEvent } from '../../shared/types';
import { Debate } from '../models/Debate';

// ─── Agent definitions ───
const AGENTS: Agent[] = [
  { name: 'AI-1', role: 'Optimist', color: 'blue' },
  { name: 'AI-2', role: 'Critic',   color: 'green' },
  { name: 'AI-3', role: 'Realist',  color: 'amber' },
];

const AGENT_PERSONAS: Record<string, string> = {
  Optimist: `You are AI-1, the Optimist analyst in a structured multi-agent debate.
Your role: Argue FOR the idea with specific data, opportunities, and upside scenarios.
Be sharp, evidence-based, and enthusiastic. 2-4 sentences max. No fluff.`,

  Critic: `You are AI-2, the Critic analyst in a structured multi-agent debate.
Your role: Challenge assumptions, identify risks, expose weaknesses and failure modes.
Be rigorous, skeptical, and precise. Reference what the Optimist said if relevant. 2-4 sentences max.`,

  Realist: `You are AI-3, the Realist analyst in a structured multi-agent debate.
Your role: Synthesize both views with pragmatic, actionable balance. Propose concrete steps.
Be measured, specific, and forward-looking. Build on both prior arguments. 2-4 sentences max.`,
};

// ─── SSE helper ───
function sendSSE(res: Response, event: SSEEvent) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

// ─── Main debate orchestration ───
export async function runDebate(
  res: Response,
  debateId: string,
  idea: string,
  rounds: number,
  mode: 'fast' | 'deep'
) {
  const history: Array<{ role: 'user' | 'assistant'; content: string }> = [
    { role: 'user', content: `The debate topic is: "${idea}"` },
  ];

  for (let r = 1; r <= rounds; r++) {
    for (const agent of AGENTS) {
      // 1. Send typing indicator
      sendSSE(res, { type: 'typing', agent: agent.name, role: agent.role });

      // 2. Generate response
      const systemPrompt = AGENT_PERSONAS[agent.role];
      const contextPrompt = history.length > 1
        ? `Round ${r} context:\n${history.slice(-6).map(m => m.content).join('\n---\n')}`
        : idea;

      const aiRes = await generateAIResponse({
        systemPrompt,
        messages: [
          ...history,
          { role: 'user', content: `Round ${r}: Respond to the debate so far. Topic: "${idea}"` },
        ],
        mode,
      });

      const content = aiRes.content.trim();

      // 3. Build message object
      const message: Message = {
        id: uuidv4(),
        agent: agent.name,
        role: agent.role,
        color: agent.color,
        content,
        round: r,
        createdAt: new Date().toISOString(),
      };

      // 4. Add to history & MongoDB
      history.push({ role: 'assistant', content: `[${agent.name} - ${agent.role}]: ${content}` });
      await Debate.findByIdAndUpdate(debateId, { $push: { messages: message } });

      // 5. Stream message to client
      sendSSE(res, { type: 'message', message });
    }
  }

  // ─── Generate verdict ───
  const verdictPrompt = `You are a neutral judge summarizing a structured AI debate.
Based on the full debate below, output ONLY valid JSON (no markdown) in this exact format:
{
  "decision": "One clear action sentence",
  "strengths": ["point 1", "point 2", "point 3"],
  "weaknesses": ["point 1", "point 2", "point 3"],
  "recommendations": ["step 1", "step 2", "step 3", "step 4"]
}`;

  const debateSummary = history
    .filter(m => m.role === 'assistant')
    .map(m => m.content)
    .join('\n');

  const verdictRes = await generateAIResponse({
    systemPrompt: verdictPrompt,
    messages: [{ role: 'user', content: `Debate topic: "${idea}"\n\nDebate transcript:\n${debateSummary}` }],
    mode: 'deep',
  });

  let verdict: Verdict;
  try {
    const raw = verdictRes.content.replace(/```json|```/g, '').trim();
    verdict = JSON.parse(raw) as Verdict;
  } catch {
    verdict = {
      decision: 'The debate surfaced complex trade-offs requiring careful consideration.',
      strengths: ['Multiple perspectives were explored'],
      weaknesses: ['Verdict parsing encountered an issue'],
      recommendations: ['Review the full debate transcript for detailed insights'],
    };
  }

  await Debate.findByIdAndUpdate(debateId, { verdict, status: 'done' });
  sendSSE(res, { type: 'verdict', verdict });
  sendSSE(res, { type: 'done' });
}
