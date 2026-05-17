import { World } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'BGP ASN Lookup',
  path: '/bgp-asn-lookup',
  description: 'Look up ASN / routing info for an IP or ASN via RIPEstat (no key).',
  keywords: ['bgp','asn','ripe','routing','prefix','network'],
  component: () => import('./bgp-asn-lookup.vue'),
  icon: World,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
