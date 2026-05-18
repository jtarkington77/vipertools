import { ShieldCheck } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'SSL Expiry Bulk Checker',
  path: '/ssl-expiry-bulk',
  description: 'Bulk TLS certificate expiry for up to 20 domains: subject, issuer, SAN count, days left, CSV export.',
  keywords: ['ssl', 'tls', 'expiry', 'bulk', 'certificate', 'date', 'monitoring'],
  component: () => import('./ssl-expiry-bulk.vue'),
  icon: ShieldCheck,
  createdAt: new Date('2026-05-18'),
  category: 'Date/Time',
});
