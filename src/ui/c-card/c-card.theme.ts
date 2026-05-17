import { defineThemes } from '../theme/theme.models';

const card = {
  backgroundColor: '#031212',
  borderColor: '#0a3a3a',
};

export const { useTheme } = defineThemes({
  dark: card,
  light: card,
});
