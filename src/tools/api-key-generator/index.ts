import { LockAccess } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'API Key / Secret Token Generator',
  path: '/api-key-generator',
  description: 'Generate cryptographically secure API keys and secret tokens (hex, base64, UUID...).',
  keywords: ['api','key','token','secret','random','uuid','base64','hex'],
  component: () => import('./api-key-generator.vue'),
  icon: LockAccess,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
