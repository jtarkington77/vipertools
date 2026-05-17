import { Cloud } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Docker Network Calculator',
  path: '/docker-network-calculator',
  description: 'Plan a Docker subnet: per-service IPs, gateway and a ready compose network config.',
  keywords: ['docker', 'network', 'calculator', 'subnet', 'cidr', 'bridge', 'overlay', 'compose'],
  component: () => import('./docker-network-calculator.vue'),
  icon: Cloud,
  createdAt: new Date('2026-05-17'),
  category: 'Docker',
});
