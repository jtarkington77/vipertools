import { ShieldCheck } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Certificate Chain Validator',
  path: '/certificate-chain-validator',
  description: 'Validate a PEM certificate chain order, issuer linkage and validity.',
  keywords: ['certificate','chain','validate','x509','ssl','tls','issuer'],
  component: () => import('./certificate-chain-validator.vue'),
  icon: ShieldCheck,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
