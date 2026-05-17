import { defineThemes } from '../theme/theme.models';

const input = {
  backgroundColor: '#020d0d',
  borderColor: '#0a3a3a',

  focus: {
    backgroundColor: 'rgba(0, 212, 200, 0.06)',
  },
};

export const { useTheme } = defineThemes({
  dark: input,
  light: input,
});
