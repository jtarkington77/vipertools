import { ShieldLock } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'IP Reputation Checker',
  path: '/ip-reputation-checker',
  description: 'Check an IP against AbuseIPDB (bring your own free API key).',
  keywords: ['abuseipdb','reputation','ip','threat','abuse','blocklist'],
  component: () => import('./ip-reputation-checker.vue'),
  icon: ShieldLock,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
