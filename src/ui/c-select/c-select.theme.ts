import { defineThemes } from '../theme/theme.models';
import { appThemes } from '../theme/themes';

const sizes = {
  small: {
    height: '28px',
    fontSize: '12px',
  },
  medium: {
    height: '34px',
    fontSize: '14px',
  },
  large: {
    height: '40px',
    fontSize: '16px',
  },
};

const select = {
  sizes,

  backgroundColor: '#020d0d',
  borderColor: '#0a3a3a',
  dropdownShadow: 'rgba(0, 212, 200, 0.15) 0px 8px 24px',

  option: {
    hover: {
      backgroundColor: 'rgba(0, 212, 200, 0.12)',
    },
    active: {
      textColor: appThemes.dark.primary.color,
    },
  },

  focus: {
    backgroundColor: 'rgba(0, 212, 200, 0.06)',
  },
};

export const { useTheme } = defineThemes({
  dark: select,
  light: select,
});
