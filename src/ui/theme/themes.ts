import { defineThemes } from './theme.models';

// VenomousViper Labs — ViperTools matrix palette (locked dark)
const viperTheme = {
  background: '#041a1a',
  text: {
    baseColor: '#e0f0f0',
    mutedColor: '#6f9f9b',
  },
  default: {
    color: 'rgba(0, 212, 200, 0.06)',
    colorHover: 'rgba(0, 212, 200, 0.14)',
    colorPressed: 'rgba(0, 212, 200, 0.22)',
  },
  primary: {
    color: '#00d4c8',
    colorHover: '#2ce8db',
    colorPressed: '#00b3a8',
    colorFaded: 'rgba(0, 212, 200, 0.16)',
  },
  warning: {
    color: '#f5a623',
    colorHover: '#f5a623',
    colorPressed: '#f5a623',
    colorFaded: 'rgba(245, 166, 35, 0.18)',
  },
  success: {
    color: '#00d4c8',
    colorHover: '#2ce8db',
    colorPressed: '#00b3a8',
    colorFaded: 'rgba(0, 212, 200, 0.16)',
  },
  error: {
    color: '#ff5c7c',
    colorHover: '#ff7390',
    colorPressed: '#e8476a',
    colorFaded: 'rgba(255, 92, 124, 0.18)',
  },
  loading_background: '#041a1a',
};

export const { themes: appThemes, useTheme: useAppTheme } = defineThemes({
  light: viperTheme,
  dark: viperTheme,
});
