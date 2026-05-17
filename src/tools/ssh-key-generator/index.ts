import { Key } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'SSH Key Generator',
  path: '/ssh-key-generator',
  description: 'Generate RSA, ECDSA or Ed25519 SSH key pairs in OpenSSH format entirely in your browser.',
  keywords: ['ssh', 'key', 'generator', 'rsa', 'ecdsa', 'ed25519', 'openssh', 'keypair'],
  component: () => import('./ssh-key-generator.vue'),
  icon: Key,
  createdAt: new Date('2026-05-17'),
  category: 'Development',
});
