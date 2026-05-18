import { Books } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Prompt Library',
  path: '/prompt-library',
  description: 'Browse, search, organise, import/export and manage prompts saved locally by the Prompt Builder.',
  keywords: ['prompt', 'library', 'ai', 'llm', 'manager', 'localstorage', 'templates'],
  component: () => import('./prompt-library.vue'),
  icon: Books,
  createdAt: new Date('2026-05-18'),
  category: 'AI',
});
