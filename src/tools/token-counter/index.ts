import { Calculator } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Token Counter',
  path: '/token-counter',
  description: 'Estimate token counts for GPT, Claude and open models with per-model context-window usage bars. 100% client-side.',
  keywords: ['token', 'counter', 'ai', 'llm', 'context window', 'gpt', 'claude', 'tiktoken'],
  component: () => import('./token-counter.vue'),
  icon: Calculator,
  createdAt: new Date('2026-05-18'),
  category: 'AI',
});
