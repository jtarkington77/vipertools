import { AlertTriangle } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Windows IR Commands Cheatsheet',
  path: '/windows-ir-memo',
  description: 'Searchable Windows incident-response command reference for live triage and IOC collection.',
  keywords: ['windows', 'ir', 'incident response', 'cheatsheet', 'memo', 'forensics', 'dfir', 'triage', 'reference'],
  component: () => import('./windows-ir-memo.vue'),
  icon: AlertTriangle,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
