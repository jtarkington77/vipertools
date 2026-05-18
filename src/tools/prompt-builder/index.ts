import { Wand } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Prompt Builder',
  path: '/prompt-builder',
  description: 'Construct structured LLM prompts (system, role, context, task, constraints, examples, variables) with live preview & token count. Saves to your local Prompt Library.',
  keywords: ['prompt', 'builder', 'ai', 'llm', 'system prompt', 'template', 'tokens'],
  component: () => import('./prompt-builder.vue'),
  icon: Wand,
  createdAt: new Date('2026-05-18'),
  category: 'AI',
});
