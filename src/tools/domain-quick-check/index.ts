import { World } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Domain Quick Check',
  path: '/domain-quick-check',
  description: 'Fast domain triage: WHOIS summary, DNS records, SSL info, age & expiry flags in one dashboard.',
  keywords: ['domain', 'quick', 'check', 'osint', 'whois', 'dns', 'ssl', 'age'],
  component: () => import('./domain-quick-check.vue'),
  icon: World,
  createdAt: new Date('2026-05-17'),
  category: 'OSINT',
});
