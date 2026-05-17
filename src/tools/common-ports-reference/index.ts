import { ListSearch } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Common Ports Reference',
  path: '/common-ports-reference',
  description: 'Searchable reference of well-known and registered TCP/UDP ports.',
  keywords: ['ports','tcp','udp','services','reference','well-known'],
  component: () => import('./common-ports-reference.vue'),
  icon: ListSearch,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
