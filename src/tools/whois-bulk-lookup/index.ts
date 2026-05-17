import { Database } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'WHOIS Bulk Lookup',
  path: '/whois-bulk-lookup',
  description: 'Look up WHOIS for many domains/IPs at once using the backend.',
  keywords: ['whois','bulk','domain','registrar','lookup','backend'],
  component: () => import('./whois-bulk-lookup.vue'),
  icon: Database,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
