<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router';
import { NGlobalStyle, NMessageProvider, NNotificationProvider, darkTheme } from 'naive-ui';
import { get } from '@vueuse/core';
import { darkThemeOverrides } from './themes';
import { layouts } from './layouts';
import { useAppTheme } from './ui/theme/themes';
import { getITToolsSetting } from './composable/queryParams';

const route = useRoute();
const layout = computed(() => route?.meta?.layout ?? layouts.base);

// ViperTools is locked to the dark matrix theme — no light mode.
const theme = darkTheme;
const themeOverrides = darkThemeOverrides;

const { locale } = useI18n();

const colorPalette = useAppTheme();

// Create CSS custom properties for the color palette
const cssVars = computed(() => ({
  '--loading-background-color': colorPalette.value.loading_background,
}));

// Apply CSS variables to the document root - batch updates to avoid thrashing
let pendingCssUpdate = false;
watchEffect(() => {
  if (pendingCssUpdate) {
    return;
  }

  pendingCssUpdate = true;
  requestAnimationFrame(() => {
    const root = document.documentElement;
    Object.entries(cssVars.value).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    pendingCssUpdate = false;
  });
});

locale.value = get(getITToolsSetting('default_locale', locale.value));

syncRef(
  locale,
  useStorage('locale', locale),
);
</script>

<template>
  <n-config-provider :theme="theme" :theme-overrides="themeOverrides">
    <NGlobalStyle />
    <NMessageProvider placement="bottom">
      <NNotificationProvider placement="bottom-right">
        <div class="app-root">
          <component :is="layout">
            <RouterView />
          </component>
        </div>
      </NNotificationProvider>
    </NMessageProvider>
  </n-config-provider>
</template>

<style>
html {
  height: 100%;
  margin: 0;
  padding: 0;
  background-color: #041a1a;
  backface-visibility: hidden;
  -webkit-font-smoothing: antialiased;
  -webkit-backface-visibility: hidden;
}

body {
  min-height: 100%;
  margin: 0;
  padding: 0;
  background-color: #041a1a;
  color: #e0f0f0;
  /* Body text: system-ui */
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-overflow-scrolling: touch;
}

/* Headings & labels: Courier New monospace (matrix terminal feel) */
h1, h2, h3, h4, h5, h6,
.n-h1, .n-h2, .n-h3, .n-h4, .n-h5, .n-h6,
.c-card-title,
.c-input-text > .label,
.n-form-item-label,
label {
  font-family: 'Courier New', 'Courier', ui-monospace, monospace !important;
  letter-spacing: 0.5px;
}

* {
  box-sizing: border-box;
}

.app-root {
  contain: layout style paint;
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
  -webkit-overflow-scrolling: touch;
}

body .vld-container {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100vh;
  background-color: var(--loading-background-color);
  z-index: 9999;
  text-align: center;
  pointer-events: none;
}

body .vld-container.vl-active {
  pointer-events: auto;
}

body .vld-container .vl-overlay.vl-active {
  margin-top: 15%;
}
</style>
