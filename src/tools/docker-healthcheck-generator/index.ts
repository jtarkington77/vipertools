import { Heartbeat } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Docker Healthcheck Generator',
  path: '/docker-healthcheck-generator',
  description: 'Build a Dockerfile HEALTHCHECK and a compose healthcheck block for HTTP, TCP, command or DB.',
  keywords: ['docker', 'healthcheck', 'generator', 'dockerfile', 'compose', 'http', 'tcp'],
  component: () => import('./docker-healthcheck-generator.vue'),
  icon: Heartbeat,
  createdAt: new Date('2026-05-17'),
  category: 'Docker',
});
