import { Registered } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Container Registry URL Builder',
  path: '/container-registry-url-builder',
  description: 'Build pull/push commands and the full image reference for any container registry.',
  keywords: ['container', 'registry', 'docker', 'ghcr', 'ecr', 'gcr', 'acr', 'url', 'builder'],
  component: () => import('./container-registry-url-builder.vue'),
  icon: Registered,
  createdAt: new Date('2026-05-17'),
  category: 'Docker',
});
