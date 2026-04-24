import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { generateAIResponse, getActiveModels, formatModelName } from './ai.service';
import { generateValidatedAIResponse, ParsedAIResponse } from '../utils/ai.parser';
import { executeJavaScript } from '../tools/sandbox';
import { Agent, Message, Verdict, SSEEvent } from '../../shared/types';
import { Debate } from '../models/Debate';

import { buildSystemPrompt } from '../prompts';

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
  const activeConfigs = getActiveModels();
  if (activeConfigs.length === 0) {
    throw new Error('No AI models configured in environment variables.');
  }

  // Fallback to same model if less than 3 available
  const m1 = activeConfigs[0];
  const m2 = activeConfigs[1] || activeConfigs[0];
  const m3 = activeConfigs[2] || activeConfigs[0];

  const AGENTS: (Agent & { config: any })[] = [
    { name: formatModelName(m1.model), color: 'blue', config: m1 },
    { name: formatModelName(m2.model), color: 'green', config: m2 },
    { name: formatModelName(m3.model), color: 'amber', config: m3 },
  ];

  const history: Array<{ role: 'user' | 'assistant'; content: string }> = [
    { role: 'user', content: `The debate topic is: "${idea}"` },
  ];

  for (let r = 1; r <= rounds; r++) {
    for (let i = 0; i < AGENTS.length; i++) {
      const agent = AGENTS[i];
      const other1 = AGENTS[(i + 1) % 3].name;
      const other2 = AGENTS[(i + 2) % 3].name;

      sendSSE(res, { type: 'typing', agent: agent.name });

      const minThinkTime = new Promise(resolve => setTimeout(resolve, 2500));
      const systemPrompt = buildSystemPrompt(agent.name);
      
      const aiPromise = generateValidatedAIResponse({
        systemPrompt,
        messages: [
          ...history,
          { role: 'user', content: `Round ${r}: Respond to the debate so far. Topic: "${idea}"\nRemember to explicitly respond to ${other1} and ${other2}. Follow the STRICT_OUTPUT_SCHEMA.` },
        ],
        mode,
        targetConfig: agent.config
      });

      const [parsed] = await Promise.all([
        aiPromise,
        minThinkTime
      ]);

      let full_response = parsed.full_response;
      if (parsed.thoughtProcess) {
        full_response = `*Thought Process:*\n${parsed.thoughtProcess}\n\n*Response:*\n${full_response}`;
      }

      const message: Message = {
        id: uuidv4(),
        agent: agent.name,
        color: agent.color,
        summary: parsed.summary,
        content: full_response,
        ...(parsed.code_snippet && { code_snippet: parsed.code_snippet, code_output: parsed.code_output }),
        round: r,
        createdAt: new Date().toISOString(),
      };

      let historyContent = `[${agent.name}]: ${parsed.summary}\n${full_response}`;
      if (parsed.code_snippet) {
        historyContent += `\n\n[EXECUTED CODE]:\n${parsed.code_snippet}\n[OUTPUT]:\n${parsed.code_output}`;
      }

      history.push({ role: 'assistant', content: historyContent });
      await Debate.findByIdAndUpdate(debateId, { $push: { messages: message } });

      sendSSE(res, { type: 'message', message });
    }
  }

  // ─── Generate Consensus Conclusion ───
  const agentNames = AGENTS.map(a => a.name);
  const verdictPrompt = `You are a neutral arbiter summarizing a multi-model debate between ${agentNames.join(', ')}.
Evaluate the entire discussion transcript and formulate a "Consensus Conclusion" that represents the most agreed-upon stance or the definitive state of the debate.

Output ONLY valid JSON (no markdown blocks) in this exact format:
{
  "agreed_statement": "A single, clear, authoritative sentence summarizing the consensus or the prevailing conclusion.",
  "confirmed_by": ["List", "of", "agents", "whose", "arguments", "support", "this", "conclusion"],
  "minority_note": "A brief mention of any specific agent's disagreement or important caveats (max 1 sentence). Leave as empty string if full consensus."
}

CRITICAL: The "confirmed_by" array MUST only contain exact names from this list: ${agentNames.map(n => `"${n}"`).join(', ')}.`;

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
      agreed_statement: 'The models reached a complex array of viewpoints.',
      confirmed_by: ['GPT', 'Claude', 'Gemini'],
      minority_note: 'Consensus parsing encountered an issue.',
    };
  }

  await Debate.findByIdAndUpdate(debateId, { verdict, status: 'done' });
  sendSSE(res, { type: 'verdict', verdict });
  sendSSE(res, { type: 'done' });
}
