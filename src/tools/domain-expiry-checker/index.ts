import { World } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Domain Expiry Checker',
  path: '/domain-expiry-checker',
  description: 'Bulk WHOIS expiry check for up to 20 domains with rate-limited sequential lookups and color-coded status.',
  keywords: ['domain', 'expiry', 'whois', 'date', 'registrar', 'renewal', 'bulk'],
  component: () => import('./domain-expiry-checker.vue'),
  icon: World,
  createdAt: new Date('2026-05-18'),
  category: 'Date/Time',
});
