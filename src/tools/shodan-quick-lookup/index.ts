import { Search } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Shodan Quick Lookup',
  path: '/shodan-quick-lookup',
  description: 'Quick Shodan host lookup (bring your own free API key).',
  keywords: ['shodan','recon','ports','osint','ip','exposure'],
  component: () => import('./shodan-quick-lookup.vue'),
  icon: Search,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
