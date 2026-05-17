import { GitCompare } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Hash Comparison',
  path: '/hash-comparison',
  description: 'Compare two hashes, auto-detect their type and show a match result.',
  keywords: ['hash','compare','verify','checksum','match','integrity'],
  component: () => import('./hash-comparison.vue'),
  icon: GitCompare,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
