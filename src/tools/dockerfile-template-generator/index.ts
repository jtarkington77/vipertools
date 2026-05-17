import { BrandDocker } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Dockerfile Template Generator',
  path: '/dockerfile-template-generator',
  description: 'Generate a production-ready Dockerfile and .dockerignore for popular stacks.',
  keywords: ['dockerfile', 'template', 'generator', 'docker', 'multi-stage', 'dockerignore', 'best-practices'],
  component: () => import('./dockerfile-template-generator.vue'),
  icon: BrandDocker,
  createdAt: new Date('2026-05-17'),
  category: 'Docker',
});
