import { Eye } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'OSINT Cheatsheet',
  path: '/osint-memo',
  description: 'Searchable OSINT reference: Google dorks, Shodan, domain/email/username and image investigation.',
  keywords: ['osint', 'cheatsheet', 'memo', 'dorks', 'shodan', 'recon', 'investigation', 'intelligence', 'reference'],
  component: () => import('./osint-memo.vue'),
  icon: Eye,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
