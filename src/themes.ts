import type { GlobalThemeOverrides } from 'naive-ui';

// VenomousViper Labs — ViperTools matrix palette
const viper = {
  bg: '#041a1a', // main background
  panel: '#031212', // sidebar / cards / popovers
  inputBg: '#020d0d', // input fields
  accent: '#00d4c8', // cyan/teal accent
  accentHover: '#2ce8db', // brighter on hover
  accentPressed: '#00b3a8',
  accentFaded: 'rgba(0, 212, 200, 0.14)',
  text: '#e0f0f0',
  textMuted: '#6f9f9b',
  border: '#0a3a3a',
};

// The app is locked to dark (matrix) mode, but we keep both overrides in sync
// so nothing renders light even if the theme ref is ever flipped.
const overrides: GlobalThemeOverrides = {
  common: {
    primaryColor: viper.accent,
    primaryColorHover: viper.accentHover,
    primaryColorPressed: viper.accentPressed,
    primaryColorSuppl: viper.accentHover,

    textColorBase: viper.text,
    textColor1: viper.text,
    textColor2: viper.text,
    textColor3: viper.textMuted,
    textColorDisabled: viper.textMuted,
    placeholderColor: viper.textMuted,
    placeholderColorDisabled: viper.textMuted,

    baseColor: viper.bg,
    bodyColor: viper.bg,
    cardColor: viper.panel,
    modalColor: viper.panel,
    popoverColor: viper.panel,
    tableColor: viper.panel,
    tableColorHover: 'rgba(0, 212, 200, 0.06)',
    inputColor: viper.inputBg,
    inputColorDisabled: viper.inputBg,
    actionColor: viper.panel,
    tagColor: viper.inputBg,
    hoverColor: 'rgba(0, 212, 200, 0.08)',

    borderColor: viper.border,
    dividerColor: viper.border,
    closeIconColor: viper.textMuted,
    scrollbarColor: viper.border,
    scrollbarColorHover: viper.accent,
  },

  Notification: { color: viper.panel },
  Message: { colorInfo: viper.panel },

  AutoComplete: {
    peers: {
      InternalSelectMenu: { height: '500px', color: viper.panel },
    },
  },

  Menu: {
    itemHeight: '32px',
    itemTextColor: viper.text,
    itemIconColor: viper.textMuted,
    itemColorHover: 'rgba(0, 212, 200, 0.10)',
    itemTextColorHover: viper.accent,
    itemIconColorHover: viper.accent,
    itemColorActive: 'rgba(0, 212, 200, 0.18)',
    itemColorActiveHover: 'rgba(0, 212, 200, 0.24)',
    itemTextColorActive: viper.accent,
    itemTextColorActiveHover: viper.accentHover,
    itemIconColorActive: viper.accent,
    arrowColor: viper.textMuted,
  },

  Input: {
    color: viper.inputBg,
    colorFocus: viper.inputBg,
    colorDisabled: viper.inputBg,
    border: `1px solid ${viper.border}`,
    borderHover: `1px solid ${viper.accent}`,
    borderFocus: `1px solid ${viper.accent}`,
    boxShadowFocus: `0 0 8px ${viper.accent}`,
    textColor: viper.text,
    placeholderColor: viper.textMuted,
    caretColor: viper.accent,
  },

  Card: {
    color: viper.panel,
    borderColor: viper.border,
  },

  Table: {
    tdColor: viper.panel,
    thColor: viper.inputBg,
    borderColor: viper.border,
  },

  Layout: {
    color: viper.bg,
    siderColor: viper.panel,
    siderBorderColor: viper.border,
    headerColor: viper.panel,
  },

  Tooltip: {
    color: viper.panel,
    textColor: viper.text,
  },

  Popover: {
    color: viper.panel,
    textColor: viper.text,
  },
};

export const lightThemeOverrides: GlobalThemeOverrides = overrides;
export const darkThemeOverrides: GlobalThemeOverrides = overrides;
