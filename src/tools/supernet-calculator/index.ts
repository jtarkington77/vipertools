import { Affiliate } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Supernet Calculator',
  path: '/supernet-calculator',
  description: 'Find the smallest supernet (aggregate) that contains a set of subnets and how much space is wasted.',
  keywords: ['supernet','aggregate','cidr','subnet','summarization'],
  component: () => import('./supernet-calculator.vue'),
  icon: Affiliate,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
