import { useMediaQuery } from '@vueuse/core';
import { defineStore } from 'pinia';
import { type Ref, ref, watch } from 'vue';
import { useITStorage } from '@/composable/queryParams';

export const useStyleStore = defineStore('style', {
  state: () => {
    // ViperTools is locked to the dark matrix theme — no light mode anywhere.
    // Kept as a ref (and a no-op toggle) so tool editors that read
    // `styleStore.isDarkTheme` (Monaco, JSON editor, etc.) always render dark.
    const isDarkTheme = ref(true);
    const toggleDark = () => {}; // locked dark — no-op
    const isSmallScreen = useMediaQuery('(max-width: 700px)');
    const isMenuCollapsed = useITStorage('isMenuCollapsed', isSmallScreen.value) as Ref<boolean>;

    watch(isSmallScreen, v => (isMenuCollapsed.value = v));

    return {
      isDarkTheme,
      toggleDark,
      isMenuCollapsed,
      isSmallScreen,
    };
  },
});
