import { Server } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Ollama Model Reference',
  path: '/ollama-reference',
  description: 'Searchable Ollama model reference: variants, params, context, RAM needs, with copy-ready pull/run commands.',
  keywords: ['ollama', 'model', 'reference', 'ai', 'llm', 'local', 'pull', 'self-host'],
  component: () => import('./ollama-reference.vue'),
  icon: Server,
  createdAt: new Date('2026-05-18'),
  category: 'AI',
});
