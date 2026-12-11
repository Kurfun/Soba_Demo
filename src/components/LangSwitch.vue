<script setup lang="ts">
import { computed } from 'vue'
import { locale, toggleLocale, tr } from '../i18n'

/**
 * 簡約的中／英切換（淺灰底、白色圓球直接滑到另一邊）：
 *   中文：(中●)　圓球在右邊
 *   英文：(●英)　圓球在左邊
 */
const isEn = computed(() => locale.value === 'en')
</script>

<template>
  <button
    type="button"
    class="lang-switch"
    :class="{ en: isEn }"
    role="switch"
    :aria-checked="isEn"
    :aria-label="tr('切換語言（目前：中文）', 'Switch language (current: English)')"
    :title="tr('切換為英文', 'Switch to Chinese')"
    @click="toggleLocale"
  >
    <span class="lang-label zh">中</span>
    <span class="lang-label en">英</span>
    <span class="lang-ball" aria-hidden="true"></span>
  </button>
</template>

<style scoped>
.lang-switch {
  --w: 68px;
  --h: 30px;
  --pad: 3px;
  --ball: calc(var(--h) - var(--pad) * 2 - 2px);
  position: relative;
  flex: none;
  width: var(--w);
  height: var(--h);
  padding: 0;
  margin: 0;
  border: 1px solid #d4d4d8;
  border-radius: 999px;
  background: #e4e4e7;
  color: #27272a;
  font: 600 13px/1 'Noto Sans TC', 'DM Sans', sans-serif;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.lang-switch:hover { border-color: #a1a1aa; }
.lang-switch:focus-visible { outline: 2px solid #52525b; outline-offset: 2px; }

.lang-label {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: calc(var(--w) - var(--ball) - var(--pad) * 2 - 2px);
  text-align: center;
  transition: opacity 0.2s ease;
  pointer-events: none;
}
.lang-label.zh { left: var(--pad); opacity: 1; }
.lang-label.en { right: var(--pad); opacity: 0; }
.lang-switch.en .lang-label.zh { opacity: 0; }
.lang-switch.en .lang-label.en { opacity: 1; }

/* 白色圓球，只做左右滑動，不旋轉 */
.lang-ball {
  position: absolute;
  top: var(--pad);
  left: var(--pad);
  width: var(--ball);
  height: var(--ball);
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  transform: translateX(calc(var(--w) - var(--ball) - var(--pad) * 2 - 2px));
  transition: transform 0.25s ease;
}
.lang-switch.en .lang-ball { transform: translateX(0); }

@media (prefers-reduced-motion: reduce) {
  .lang-ball, .lang-label { transition: none; }
}
</style>
