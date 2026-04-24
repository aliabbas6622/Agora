// ─── Shared Types (used by both client and server) ───

export type AgentRole = 'Optimist' | 'Critic' | 'Realist';
export type AgentName = 'AI-1' | 'AI-2' | 'AI-3';
export type DebateMode = 'fast' | 'deep';
export type AIProvider = 'openai' | 'anthropic' | 'google';

export interface Agent {
  name: AgentName;
  role: AgentRole;
  color: 'blue' | 'green' | 'amber';
}

export interface Message {
  id: string;
  agent: AgentName;
  role: AgentRole;
  color: 'blue' | 'green' | 'amber';
  content: string;
  round: number;
  createdAt: string;
}

export interface Verdict {
  decision: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

export interface Debate {
  id: string;
  idea: string;
  rounds: number;
  mode: DebateMode;
  messages: Message[];
  verdict: Verdict | null;
  status: 'idle' | 'running' | 'done' | 'error';
  createdAt: string;
}

// ─── SSE Event Types ───
export type SSEEvent =
  | { type: 'init'; debateId: string }
  | { type: 'typing'; agent: AgentName; role: AgentRole }
  | { type: 'message'; message: Message }
  | { type: 'verdict'; verdict: Verdict }
  | { type: 'error'; error: string }
  | { type: 'done' };

// ─── API Request/Response ───
export interface StartDebateRequest {
  idea: string;
  rounds: number;
  mode: DebateMode;
}

export interface AIResponse {
  content: string;
}

// ─── Auth (client-side only with localStorage) ───
export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface Session {
  userId: string;
  name: string;
  email: string;
}
