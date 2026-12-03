<script setup lang="ts">
import { ChevronDown, ChevronRight } from '@lucide/vue'
import { computed } from 'vue'

import { useCollapsed } from '@/composables/useCollapsed'
import { stepGuide, type GuidePhase, type PracticeTexts } from '@/lib/englishPractice'
import type { EnglishPractice } from '@/types/english'

/**
 * Cabecera de cada paso/fase de la practica: habilidad (y parte, si el paso
 * tiene dos), la accion a hacer siempre visible, y un bloque plegable con que
 * se entrena y como funciona. Plegado o no se recuerda por navegador y es uno
 * solo para todos los pasos: quien ya se lo sabe lo cierra una vez.
 */
const props = defineProps<{
  phase: GuidePhase
  practice: EnglishPractice
  texts: PracticeTexts
}>()

const collapsed = useCollapsed('english.stepGuide', false)

const guide = computed(() =>
  stepGuide(props.phase, props.practice.config.instructions_lang, props.practice.config),
)
</script>

<template>
  <div
    class="rounded-lg border border-subtle bg-surface-hover/40 px-4 py-3 text-left"
    data-test="step-guide"
  >
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <p class="text-[11px] font-semibold uppercase tracking-wide text-accent-text">
        {{ guide.skill }}<span v-if="guide.part" class="text-muted"> · {{ guide.part }}</span>
      </p>
      <button
        type="button"
        class="flex items-center gap-1 text-xs text-muted hover:text-foreground"
        :aria-expanded="!collapsed"
        data-test="step-guide-toggle"
        @click="collapsed = !collapsed"
      >
        <component :is="collapsed ? ChevronRight : ChevronDown" class="h-3.5 w-3.5" />
        {{ collapsed ? texts.guideShow : texts.guideHide }}
      </button>
    </div>
    <p class="mt-1 text-sm font-medium text-foreground">{{ guide.action }}</p>
    <div v-if="!collapsed" class="mt-2 space-y-1.5 text-sm text-muted" data-test="step-guide-body">
      <p>{{ guide.goal }}</p>
      <ul class="list-disc space-y-0.5 pl-5">
        <li v-for="line in guide.how" :key="line">{{ line }}</li>
      </ul>
    </div>
  </div>
</template>
