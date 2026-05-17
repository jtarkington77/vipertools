import { Cpu } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Docker Resource Limits Calculator',
  path: '/docker-resource-limits-calculator',
  description: 'Allocate host RAM/CPU across services and get docker flags or a compose resources block.',
  keywords: ['docker', 'resource', 'limits', 'memory', 'cpu', 'cpus', 'compose', 'calculator'],
  component: () => import('./docker-resource-limits-calculator.vue'),
  icon: Cpu,
  createdAt: new Date('2026-05-17'),
  category: 'Docker',
});
