import { MapPin } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'IP Quick Check',
  path: '/ip-quick-check',
  description: 'Fast IP triage: geo, ASN, private/bogon detection and optional AbuseIPDB, in one dashboard.',
  keywords: ['ip', 'quick', 'check', 'osint', 'geo', 'asn', 'abuseipdb', 'reputation'],
  component: () => import('./ip-quick-check.vue'),
  icon: MapPin,
  createdAt: new Date('2026-05-17'),
  category: 'OSINT',
});
