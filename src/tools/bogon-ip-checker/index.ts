import { Ban } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Bogon / Private IP Checker',
  path: '/bogon-ip-checker',
  description: 'Classify an IP or CIDR as public, private, bogon, loopback, link-local or multicast.',
  keywords: ['bogon','private','rfc1918','public','loopback','multicast'],
  component: () => import('./bogon-ip-checker.vue'),
  icon: Ban,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
