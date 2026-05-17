<script lang="ts" setup>
import { Home2, Menu2 } from '@vicons/tabler';
import { NIcon } from 'naive-ui';
import { storeToRefs } from 'pinia';
import { RouterLink } from 'vue-router';
import MenuLayout from '../components/MenuLayout.vue';
import NavbarButtons from '../components/NavbarButtons.vue';
import CollapsibleToolMenu from '@/components/CollapsibleToolMenu.vue';
import { config } from '@/config';
import { useStyleStore } from '@/stores/style.store';
import { useToolStore } from '@/tools/tools.store';
import type { ToolCategory } from '@/tools/tools.types';

const styleStore = useStyleStore();
const version = config.app.version;
const commitSha = config.app.lastCommitSha.slice(0, 7);

const { t } = useI18n();

const toolStore = useToolStore();
const { favoriteTools, toolsByCategory } = storeToRefs(toolStore);

const tools = computed<ToolCategory[]>(() => [
  ...(favoriteTools.value.length > 0 ? [{ name: t('tools.categories.favorite-tools'), components: favoriteTools.value }] : []),
  ...toolsByCategory.value,
]);
</script>

<template>
  <MenuLayout class="menu-layout" :class="{ isSmallScreen: styleStore.isSmallScreen }">
    <template #sider>
      <div class="sider-layout">
        <RouterLink to="/" class="hero-wrapper">
          <div class="text-wrapper">
            <!-- Exact same image + technique as the splash screen (public/logo.svg):
                 inline SVG <image href="/logo.png">, no CSS filters, no CSS sizing. -->
            <svg
              class="logo"
              xmlns="http://www.w3.org/2000/svg"
              xmlns:xlink="http://www.w3.org/1999/xlink"
              width="110"
              height="110"
              viewBox="0 0 110 110"
              fill="none"
            >
              <image href="/logo.png" xlink:href="/logo.png" x="0" y="0" width="110" height="110" />
            </svg>
            <div class="title">
              VIPERTOOLS
            </div>
            <div class="subtitle">
              VENOMOUSVIPER LABS
            </div>
          </div>
        </RouterLink>

        <div class="sider-content">
        <div v-if="styleStore.isSmallScreen" flex flex-col items-center>
          <locale-selector w="90%" />

          <div flex justify-center>
            <NavbarButtons />
          </div>
        </div>

        <CollapsibleToolMenu :tools-by-category="tools" />

          <div class="footer">
            <div>
              ViperTools v{{ version }}<template v-if="commitSha && commitSha.length > 0"> - {{ commitSha }}</template>
            </div>
            <div>
              © {{ new Date().getFullYear() }} VenomousViper Labs
            </div>
          </div>
        </div>
      </div>
    </template>

    <template #content>
      <div class="app-navbar" flex items-center justify-center gap-2>
        <c-button
          circle
          variant="text"
          :aria-label="$t('home.toggleMenu')"
          @click="styleStore.isMenuCollapsed = !styleStore.isMenuCollapsed"
        >
          <NIcon size="25" :component="Menu2" />
        </c-button>

        <c-tooltip :tooltip="$t('home.home')" position="bottom">
          <c-button to="/" circle variant="text" :aria-label="$t('home.home')">
            <NIcon size="25" :component="Home2" />
          </c-button>
        </c-tooltip>

        <c-tooltip :tooltip="$t('home.uiLib')" position="bottom">
          <c-button v-if="config.app.env === 'development'" to="/c-lib" circle variant="text" :aria-label="$t('home.uiLib')">
            <icon-mdi:brush-variant text-20px />
          </c-button>
        </c-tooltip>

        <command-palette />

        <locale-selector v-if="!styleStore.isSmallScreen" />

        <div>
          <NavbarButtons v-if="!styleStore.isSmallScreen" />
        </div>
      </div>
      <slot />
    </template>
  </MenuLayout>
</template>

<style lang="less" scoped>
// ::v-deep(.n-layout-scroll-container) {
//     @percent: 4%;
//     @position: 25px;
//     @size: 50px;
//     @color: #eeeeee25;
//     background-image: radial-gradient(@color @percent, transparent @percent),
//         radial-gradient(@color @percent, transparent @percent);
//     background-position: 0 0, @position @position;
//     background-size: @size @size;
// }

.app-navbar {
  position: sticky;
  top: 0;
  z-index: 20;
  padding: 10px 16px;
  background-color: #031212;
  border-bottom: 1px solid #0a3a3a;
  box-shadow: 0 0 10px rgba(0, 212, 200, 0.08);
}

.footer {
  text-align: center;
  color: #4f7a76;
  margin-top: 20px;
  padding: 20px 0;
  font-family: 'Courier New', 'Courier', ui-monospace, monospace;
  font-size: 12px;
}

.sider-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background-color: #031212;
}

.sider-content {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-top: 20px;
  padding-bottom: 50px;

  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: #0a3a3a;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: #00d4c8;
  }

  scrollbar-width: thin;
  scrollbar-color: #0a3a3a transparent;
}

.hero-wrapper {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px 0;
  overflow: hidden;
  width: inherit;
  text-decoration: none;
  background-color: #031212;
  border-bottom: 1px solid #0a3a3a;

  .text-wrapper {
    width: 100%;
    text-align: center;
    font-family: 'Courier New', 'Courier', ui-monospace, monospace;

    .logo {
      display: block;
      margin: 0 auto 10px;
      background-color: transparent;
      /* Only a cyan drop-shadow glow — no invert/hue-rotate/brightness. */
      filter: drop-shadow(0 0 8px rgba(0, 212, 200, 0.6));
      transition: filter 0.25s ease;
    }

    .title {
      font-size: 24px;
      font-weight: 700;
      letter-spacing: 4px;
      color: #00d4c8;
      text-shadow: 0 0 8px rgba(0, 212, 200, 0.65);
    }

    .subtitle {
      margin-top: 3px;
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 4px;
      color: #00d4c8;
      opacity: 0.7;
    }
  }

  &:hover .logo {
    filter: drop-shadow(0 0 14px rgba(0, 212, 200, 0.9));
  }
}
</style>
