import { History } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Wayback Machine Quick Lookup',
  path: '/wayback-lookup',
  description: 'Query the Internet Archive CDX API for a URL: first/last snapshot, totals and a per-year timeline.',
  keywords: ['wayback', 'archive', 'osint', 'cdx', 'snapshot', 'history', 'web.archive.org'],
  component: () => import('./wayback-lookup.vue'),
  icon: History,
  createdAt: new Date('2026-05-17'),
  category: 'OSINT',
});
