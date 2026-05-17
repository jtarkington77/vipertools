<script setup lang="ts">
import { World } from '@vicons/tabler';
import { useThemeVars } from 'naive-ui';
import FavoriteButton from './FavoriteButton.vue';
import type { Tool } from '@/tools/tools.types';

const props = defineProps<{ tool: Tool & { category: string } }>();
const { tool } = toRefs(props);
const theme = useThemeVars();
</script>

<template>
  <router-link :to="tool.path" class="it-tool-link decoration-none">
    <c-card class="h-full transition transition-duration-0.5s !border-2px !hover:border-primary">
      <div flex items-center justify-between>
        <n-icon class="text-neutral-400 dark:text-neutral-600" size="40" :component="tool.icon" />

        <div flex items-center gap-8px>
          <div
            v-if="tool.isNew"
            class="rounded-full px-8px py-3px text-xs text-white dark:text-neutral-800"
            :style="{
              'background-color': theme.primaryColor,
            }"
          >
            {{ $t('toolCard.new') }}
          </div>

          <FavoriteButton :tool="tool" />
        </div>
      </div>

      <div class="tool-card-name truncat my-5px text-lg">
        {{ tool.name }}
        <World
          v-if="tool.externAccessDescription"
          class="tool-privacy-icon"
        />
      </div>

      <div class="tool-card-desc line-clamp-2">
        {{ tool.description }}
      </div>
    </c-card>
  </router-link>
</template>

<style lang="css" scoped>
.tool-privacy-icon {
  display: inline-block;
  height: .9em;
}

.tool-card-name {
  color: #00d4c8;
  font-family: 'Courier New', 'Courier', ui-monospace, monospace;
  text-shadow: 0 0 6px rgba(0, 212, 200, 0.35);
}

.tool-card-desc {
  color: #e0f0f0;
  opacity: 0.75;
}
</style>
