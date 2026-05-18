import { Sitemap } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'CIDR List Sorter',
  path: '/cidr-list-sorter',
  description: 'Sort, dedupe, validate, remove overlaps and merge adjacent CIDRs into supernets.',
  keywords: ['cidr', 'list', 'sorter', 'supernet', 'overlap', 'merge', 'data', 'subnet'],
  component: () => import('./cidr-list-sorter.vue'),
  icon: Sitemap,
  createdAt: new Date('2026-05-18'),
  category: 'Data',
});
