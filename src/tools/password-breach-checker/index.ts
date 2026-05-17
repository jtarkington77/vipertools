import { ShieldLock } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Password Breach Checker',
  path: '/password-breach-checker',
  description: 'Check a password against Have I Been Pwned using privacy-preserving k-anonymity.',
  keywords: ['password','breach','pwned','hibp','leak','k-anonymity'],
  component: () => import('./password-breach-checker.vue'),
  icon: ShieldLock,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
