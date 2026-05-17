import { Plug } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Service Banner Grabber',
  path: '/service-banner-grabber',
  description: 'Grab a service banner from a host:port via the backend.',
  keywords: ['banner','grabber','port','service','recon','backend'],
  component: () => import('./service-banner-grabber.vue'),
  icon: Plug,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
