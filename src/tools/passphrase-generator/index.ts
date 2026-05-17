import { Dice } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Passphrase Generator (Diceware)',
  path: '/passphrase-generator',
  description: 'Generate Diceware passphrases from the embedded EFF large wordlist with entropy estimates.',
  keywords: ['passphrase','diceware','eff','wordlist','password','entropy'],
  component: () => import('./passphrase-generator.vue'),
  icon: Dice,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
