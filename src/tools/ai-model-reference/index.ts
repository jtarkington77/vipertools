import { Robot } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'AI Model Comparison Reference',
  path: '/ai-model-reference',
  description: 'Searchable comparison of major LLMs: context window, output limits, training cutoff, strengths, pricing tier, multimodal.',
  keywords: ['ai', 'model', 'comparison', 'llm', 'reference', 'claude', 'gpt', 'gemini', 'llama', 'context window'],
  component: () => import('./ai-model-reference.vue'),
  icon: Robot,
  createdAt: new Date('2026-05-18'),
  category: 'AI',
});
