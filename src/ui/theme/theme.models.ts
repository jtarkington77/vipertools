export { defineThemes };

// ViperTools is locked to the dark matrix theme — no light mode anywhere.
function defineThemes<Theme>(themes: { light: Theme; dark: Theme }) {
  return {
    themes,
    useTheme() {
      return computed(() => themes.dark);
    },
  };
}
