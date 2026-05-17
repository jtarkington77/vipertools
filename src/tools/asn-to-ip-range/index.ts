import { Ladder } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'ASN to IP Range Lookup',
  path: '/asn-to-ip-range',
  description: 'List all IP prefixes announced by an ASN via RIPEstat (no key).',
  keywords: ['asn','prefixes','ripe','ip','range','bgp'],
  component: () => import('./asn-to-ip-range.vue'),
  icon: Ladder,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
