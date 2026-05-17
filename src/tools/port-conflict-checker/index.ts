import { ArrowsSplit } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Port Conflict Checker',
  path: '/port-conflict-checker',
  description: 'Detect overlaps and conflicts in a list of ports or port ranges.',
  keywords: ['ports','conflict','overlap','firewall','ranges'],
  component: () => import('./port-conflict-checker.vue'),
  icon: ArrowsSplit,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
