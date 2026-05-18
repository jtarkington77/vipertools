import { BrandGoogle } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Google Dork Builder',
  path: '/google-dork-builder',
  description: 'Visually build advanced search-operator queries, run them on Google/Bing/DuckDuckGo, save templates.',
  keywords: ['google', 'dork', 'builder', 'osint', 'search operators', 'recon', 'filetype'],
  component: () => import('./google-dork-builder.vue'),
  icon: BrandGoogle,
  createdAt: new Date('2026-05-17'),
  category: 'OSINT',
});
