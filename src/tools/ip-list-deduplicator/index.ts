import { Filter } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'IP List Deduplicator',
  path: '/ip-list-deduplicator',
  description: 'Deduplicate, numerically sort, validate, split public/private, expand or summarize a list of IPs/CIDRs.',
  keywords: ['ip', 'list', 'deduplicate', 'dedupe', 'sort', 'cidr', 'data', 'unique'],
  component: () => import('./ip-list-deduplicator.vue'),
  icon: Filter,
  createdAt: new Date('2026-05-18'),
  category: 'Data',
});
