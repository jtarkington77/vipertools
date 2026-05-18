import { FileText } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'AI Output Formatter',
  path: '/ai-output-formatter',
  description: 'Auto-detect AI output (JSON, Markdown, code, tables, lists), strip filler/disclaimers, and re-emit as MD/text/HTML/JSON/CSV.',
  keywords: ['ai', 'output', 'formatter', 'cleanup', 'markdown', 'json', 'strip', 'llm'],
  component: () => import('./ai-output-formatter.vue'),
  icon: FileText,
  createdAt: new Date('2026-05-18'),
  category: 'AI',
});
