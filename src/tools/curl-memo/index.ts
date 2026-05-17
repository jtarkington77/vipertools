import { World } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Curl Cheatsheet',
  path: '/curl-memo',
  description: 'Searchable curl reference: requests, headers, auth, uploads, TLS, proxy and API patterns.',
  keywords: ['curl', 'cheatsheet', 'memo', 'http', 'api', 'rest', 'download', 'tls', 'reference'],
  component: () => import('./curl-memo.vue'),
  icon: World,
  createdAt: new Date('2026-05-17'),
  category: 'Cheatsheets',
});
