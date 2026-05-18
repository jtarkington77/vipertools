import { Microscope } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'System Prompt Analyzer',
  path: '/system-prompt-analyzer',
  description: 'Score a system prompt: structure, weaknesses, contradictions, injection resilience, token estimate and fixes.',
  keywords: ['system prompt', 'analyzer', 'ai', 'llm', 'quality', 'guardrails', 'review'],
  component: () => import('./system-prompt-analyzer.vue'),
  icon: Microscope,
  createdAt: new Date('2026-05-18'),
  category: 'AI',
});
