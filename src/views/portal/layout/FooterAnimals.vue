<template>
  <!--
    页脚趴边十二生肖（原创手绘 SVG，无任何外部图片素材）：
    鼠 / 牛 / 虎 / 兔 / 龙 / 蛇 / 马 / 羊 / 猴 / 鸡 / 狗 / 猪 一排趴在页脚上边缘，爪子垂过边缘。
    - 透明背景、pointer-events:none，纯装饰 aria-hidden，不拦截点击、不进无障碍树；
    - 占位高度固定（clamp），IntersectionObserver 接近视口才渲染 SVG，懒加载且无布局抖动；
    - 响应式：桌面 12 只完整排列；平板（<=720px）留 8 只；移动（<=480px）留 6 只，其余自动放大不挤压；
    - 深色模式：整体降亮度/饱和度并加柔和投影，融入深色底；
    - prefers-reduced-motion 时关闭浮动动画。
  -->
  <div ref="rootRef" class="footer-animals" aria-hidden="true">
    <div v-if="visible" class="footer-animals-row">
      <!-- 鼠 -->
      <svg class="fa fa-zodiac-rat" data-zodiac="rat" viewBox="0 0 120 104" focusable="false">
        <circle cx="28" cy="30" r="16" fill="#9aa3ad" />
        <circle cx="92" cy="30" r="16" fill="#9aa3ad" />
        <circle cx="28" cy="30" r="9" fill="#f6b8c6" />
        <circle cx="92" cy="30" r="9" fill="#f6b8c6" />
        <ellipse cx="60" cy="60" rx="36" ry="33" fill="#aeb6bf" />
        <path d="M38 68 Q60 52 82 68 Q78 90 60 92 Q42 90 38 68Z" fill="#e9edf1" />
        <circle cx="45" cy="54" r="4" fill="#2b2f36" />
        <circle cx="75" cy="54" r="4" fill="#2b2f36" />
        <ellipse cx="60" cy="70" rx="6" ry="4.6" fill="#f28ba0" />
        <rect x="54" y="79" width="12" height="9" rx="2" fill="#fff" stroke="#d5dbe2" stroke-width="1.5" />
        <path d="M60 79v9M30 66l-16-3M31 73l-16 2M90 66l16-3M89 73l16 2" stroke="#8b95a1" stroke-width="2" stroke-linecap="round" />
        <circle cx="35" cy="68" r="5.5" fill="#f6a8b8" opacity=".7" />
        <circle cx="85" cy="68" r="5.5" fill="#f6a8b8" opacity=".7" />
        <ellipse cx="28" cy="96" rx="12" ry="8" fill="#9aa3ad" />
        <ellipse cx="92" cy="96" rx="12" ry="8" fill="#9aa3ad" />
        <path d="M23 92v7M30 91v8M87 91v8M94 92v7" stroke="#77818c" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 牛 -->
      <svg class="fa fa-zodiac-ox fa-hide-tablet" data-zodiac="ox" viewBox="0 0 120 104" focusable="false">
        <path d="M32 34 Q18 26 16 12 Q30 14 38 26Z" fill="#e8dcc4" />
        <path d="M88 34 Q102 26 104 12 Q90 14 82 26Z" fill="#e8dcc4" />
        <ellipse cx="24" cy="48" rx="13" ry="8" fill="#faf7f1" transform="rotate(-24 24 48)" />
        <ellipse cx="96" cy="48" rx="13" ry="8" fill="#faf7f1" transform="rotate(24 96 48)" />
        <ellipse cx="25" cy="48" rx="7" ry="4" fill="#f6b8c6" transform="rotate(-24 25 48)" />
        <ellipse cx="95" cy="48" rx="7" ry="4" fill="#f6b8c6" transform="rotate(24 95 48)" />
        <ellipse cx="60" cy="60" rx="36" ry="34" fill="#faf7f1" />
        <path d="M30 44 Q44 30 56 40 Q50 56 36 56 Q26 54 30 44Z" fill="#4a4a55" />
        <path d="M84 34 Q94 44 88 56 Q76 52 78 40 Q80 32 84 34Z" fill="#4a4a55" />
        <circle cx="45" cy="58" r="3.6" fill="#33241a" />
        <circle cx="75" cy="58" r="3.6" fill="#33241a" />
        <ellipse cx="60" cy="79" rx="21" ry="14" fill="#f8cdd6" />
        <ellipse cx="51" cy="79" rx="3.6" ry="5" fill="#d97f96" />
        <ellipse cx="69" cy="79" rx="3.6" ry="5" fill="#d97f96" />
        <circle cx="60" cy="93" r="6" fill="none" stroke="#e0a83c" stroke-width="3" />
        <ellipse cx="28" cy="96" rx="12" ry="8" fill="#4a4a55" />
        <ellipse cx="92" cy="96" rx="12" ry="8" fill="#4a4a55" />
        <path d="M28 90v10M92 90v10" stroke="#2f2f37" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 虎 -->
      <svg class="fa fa-zodiac-tiger fa-hide-mobile" data-zodiac="tiger" viewBox="0 0 120 104" focusable="false">
        <circle cx="30" cy="30" r="13" fill="#f59e4c" />
        <circle cx="90" cy="30" r="13" fill="#f59e4c" />
        <circle cx="30" cy="30" r="6.5" fill="#fbd9ae" />
        <circle cx="90" cy="30" r="6.5" fill="#fbd9ae" />
        <circle cx="60" cy="58" r="37" fill="#f7a950" />
        <path d="M48 26v10M60 23v11M72 26v10M26 52l10 3M26 66l10-2M94 52l-10 3M94 66l-10-2" stroke="#8a4b16" stroke-width="4" stroke-linecap="round" />
        <ellipse cx="60" cy="74" rx="19" ry="14" fill="#fff4e4" />
        <circle cx="45" cy="55" r="3.6" fill="#33241a" />
        <circle cx="75" cy="55" r="3.6" fill="#33241a" />
        <path d="M54 67h12l-6 7z" fill="#e56b7f" />
        <path d="M60 74v4M60 78q-5 5-10 2M60 78q5 5 10 2" stroke="#8a4b16" stroke-width="2.4" fill="none" stroke-linecap="round" />
        <circle cx="34" cy="68" r="5.5" fill="#f6a8b8" opacity=".7" />
        <circle cx="86" cy="68" r="5.5" fill="#f6a8b8" opacity=".7" />
        <ellipse cx="28" cy="96" rx="12" ry="8" fill="#f59e4c" />
        <ellipse cx="92" cy="96" rx="12" ry="8" fill="#f59e4c" />
        <path d="M23 92v7M30 91v8M87 91v8M94 92v7" stroke="#8a4b16" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 兔 -->
      <svg class="fa fa-zodiac-rabbit" data-zodiac="rabbit" viewBox="0 0 120 104" focusable="false">
        <ellipse cx="42" cy="24" rx="10" ry="23" fill="#f1ede6" transform="rotate(-9 42 24)" />
        <ellipse cx="78" cy="24" rx="10" ry="23" fill="#f1ede6" transform="rotate(9 78 24)" />
        <ellipse cx="42" cy="26" rx="4.5" ry="15" fill="#f6b8c6" transform="rotate(-9 42 26)" />
        <ellipse cx="78" cy="26" rx="4.5" ry="15" fill="#f6b8c6" transform="rotate(9 78 26)" />
        <ellipse cx="60" cy="66" rx="35" ry="30" fill="#faf7f1" />
        <circle cx="46" cy="62" r="3.6" fill="#33241a" />
        <circle cx="74" cy="62" r="3.6" fill="#33241a" />
        <path d="M55 71h10l-5 6z" fill="#f28ba0" />
        <rect x="54" y="79" width="12" height="10" rx="2" fill="#fff" stroke="#e3d9cc" stroke-width="1.6" />
        <path d="M60 79v10" stroke="#e3d9cc" stroke-width="1.6" />
        <circle cx="35" cy="73" r="6" fill="#f6a8b8" opacity=".75" />
        <circle cx="85" cy="73" r="6" fill="#f6a8b8" opacity=".75" />
        <ellipse cx="28" cy="96" rx="12" ry="8" fill="#f1ede6" />
        <ellipse cx="92" cy="96" rx="12" ry="8" fill="#f1ede6" />
        <path d="M23 92v7M30 91v8M87 91v8M94 92v7" stroke="#cfc4b2" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 龙 -->
      <svg class="fa fa-zodiac-dragon" data-zodiac="dragon" viewBox="0 0 120 104" focusable="false">
        <path d="M38 30 Q26 14 14 16 Q24 28 24 40 Q32 36 38 30Z" fill="#f2c14e" />
        <path d="M82 30 Q94 14 106 16 Q96 28 96 40 Q88 36 82 30Z" fill="#f2c14e" />
        <path d="M44 24 L52 8 L58 22 L66 7 L72 22 L80 12 L80 28 Q60 18 44 24Z" fill="#e56b7f" />
        <ellipse cx="60" cy="60" rx="37" ry="34" fill="#3fae8a" />
        <circle cx="42" cy="42" r="10" fill="#3fae8a" />
        <circle cx="78" cy="42" r="10" fill="#3fae8a" />
        <circle cx="42" cy="41" r="6" fill="#fff" />
        <circle cx="78" cy="41" r="6" fill="#fff" />
        <circle cx="42" cy="42" r="3" fill="#1f2d28" />
        <circle cx="78" cy="42" r="3" fill="#1f2d28" />
        <rect x="34" y="62" width="52" height="24" rx="12" fill="#bfe8d4" />
        <circle cx="48" cy="70" r="2.6" fill="#2c7a5f" />
        <circle cx="72" cy="70" r="2.6" fill="#2c7a5f" />
        <path d="M42 84 L48 84 L45 92Z M74 84 L80 84 L77 92Z" fill="#fff" />
        <path d="M36 66 Q18 62 12 50M84 66 Q102 62 108 50" stroke="#f2c14e" stroke-width="3" fill="none" stroke-linecap="round" />
        <circle cx="32" cy="60" r="5" fill="#f6a8b8" opacity=".65" />
        <circle cx="88" cy="60" r="5" fill="#f6a8b8" opacity=".65" />
        <ellipse cx="28" cy="96" rx="12" ry="8" fill="#359678" />
        <ellipse cx="92" cy="96" rx="12" ry="8" fill="#359678" />
        <path d="M22 92v7M29 91v8M88 91v8M95 92v7" stroke="#f2c14e" stroke-width="2.4" stroke-linecap="round" />
      </svg>

      <!-- 蛇 -->
      <svg class="fa fa-zodiac-snake fa-hide-tablet" data-zodiac="snake" viewBox="0 0 120 104" focusable="false">
        <ellipse cx="60" cy="58" rx="34" ry="37" fill="#66bb6a" />
        <path d="M34 42 Q60 28 86 42M30 58 Q60 44 90 58M34 74 Q60 62 86 74" stroke="#43a047" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55" />
        <ellipse cx="60" cy="72" rx="22" ry="18" fill="#dcedc8" />
        <circle cx="45" cy="50" r="5" fill="#fff" />
        <circle cx="75" cy="50" r="5" fill="#fff" />
        <circle cx="45" cy="51" r="2.8" fill="#22301f" />
        <circle cx="75" cy="51" r="2.8" fill="#22301f" />
        <circle cx="47" cy="64" r="2" fill="#2e7d32" />
        <circle cx="73" cy="64" r="2" fill="#2e7d32" />
        <path d="M48 74q12 7 24 0" stroke="#2e7d32" stroke-width="2.6" fill="none" stroke-linecap="round" />
        <path d="M60 78v9M60 87l-6 7M60 87l6 7" stroke="#e56b7f" stroke-width="3" fill="none" stroke-linecap="round" />
        <circle cx="36" cy="66" r="5.5" fill="#f6a8b8" opacity=".7" />
        <circle cx="84" cy="66" r="5.5" fill="#f6a8b8" opacity=".7" />
        <path d="M18 96 Q34 86 46 96 Q34 104 18 96ZM102 96 Q86 86 74 96 Q86 104 102 96Z" fill="#43a047" />
      </svg>

      <!-- 马 -->
      <svg class="fa fa-zodiac-horse" data-zodiac="horse" viewBox="0 0 120 104" focusable="false">
        <path d="M36 38 L30 10 L52 26Z" fill="#a9744f" />
        <path d="M84 38 L90 10 L68 26Z" fill="#a9744f" />
        <path d="M38 30 L35 17 L47 25Z" fill="#f6b8c6" />
        <path d="M82 30 L85 17 L73 25Z" fill="#f6b8c6" />
        <path d="M44 18 Q60 4 76 18 L72 44 Q60 34 48 44Z" fill="#5d4037" />
        <ellipse cx="60" cy="60" rx="33" ry="36" fill="#b9835a" />
        <path d="M50 26 Q60 44 58 60 L62 60 Q60 44 70 26 Q60 20 50 26Z" fill="#5d4037" />
        <ellipse cx="60" cy="80" rx="20" ry="15" fill="#e8c39a" />
        <circle cx="44" cy="54" r="3.8" fill="#33241a" />
        <circle cx="76" cy="54" r="3.8" fill="#33241a" />
        <ellipse cx="51" cy="79" rx="3.4" ry="4.6" fill="#8a5a3b" />
        <ellipse cx="69" cy="79" rx="3.4" ry="4.6" fill="#8a5a3b" />
        <path d="M52 90q8 5 16 0" stroke="#8a5a3b" stroke-width="2.4" fill="none" stroke-linecap="round" />
        <circle cx="34" cy="68" r="5.5" fill="#f6a8b8" opacity=".65" />
        <circle cx="86" cy="68" r="5.5" fill="#f6a8b8" opacity=".65" />
        <ellipse cx="28" cy="96" rx="12" ry="8" fill="#8a5a3b" />
        <ellipse cx="92" cy="96" rx="12" ry="8" fill="#8a5a3b" />
        <path d="M28 90v10M92 90v10" stroke="#5d4037" stroke-width="2.4" stroke-linecap="round" />
      </svg>

      <!-- 羊 -->
      <svg class="fa fa-zodiac-goat fa-hide-tablet" data-zodiac="goat" viewBox="0 0 120 104" focusable="false">
        <path d="M36 36 Q14 34 16 16 Q30 8 40 22 Q30 24 30 32 Q34 38 42 36Z" fill="#d9c7a7" />
        <path d="M84 36 Q106 34 104 16 Q90 8 80 22 Q90 24 90 32 Q86 38 78 36Z" fill="#d9c7a7" />
        <ellipse cx="25" cy="52" rx="12" ry="7" fill="#f3ead9" transform="rotate(-28 25 52)" />
        <ellipse cx="95" cy="52" rx="12" ry="7" fill="#f3ead9" transform="rotate(28 95 52)" />
        <ellipse cx="60" cy="60" rx="34" ry="34" fill="#f7f1e3" />
        <circle cx="44" cy="34" r="11" fill="#fff" />
        <circle cx="60" cy="29" r="12" fill="#fff" />
        <circle cx="76" cy="34" r="11" fill="#fff" />
        <circle cx="45" cy="58" r="3.6" fill="#33241a" />
        <circle cx="75" cy="58" r="3.6" fill="#33241a" />
        <ellipse cx="60" cy="74" rx="15" ry="11" fill="#f3d9cf" />
        <path d="M54 71h12l-6 6z" fill="#d97f96" />
        <path d="M52 86 L60 100 L68 86 Q60 91 52 86Z" fill="#e8dcc4" />
        <circle cx="35" cy="70" r="5.5" fill="#f6a8b8" opacity=".7" />
        <circle cx="85" cy="70" r="5.5" fill="#f6a8b8" opacity=".7" />
        <ellipse cx="28" cy="96" rx="12" ry="8" fill="#d9c7a7" />
        <ellipse cx="92" cy="96" rx="12" ry="8" fill="#d9c7a7" />
        <path d="M28 90v10M92 90v10" stroke="#b39d78" stroke-width="2.4" stroke-linecap="round" />
      </svg>

      <!-- 猴 -->
      <svg class="fa fa-zodiac-monkey fa-hide-mobile" data-zodiac="monkey" viewBox="0 0 120 104" focusable="false">
        <circle cx="23" cy="54" r="14" fill="#8a6248" />
        <circle cx="97" cy="54" r="14" fill="#8a6248" />
        <circle cx="23" cy="54" r="7" fill="#e8c39a" />
        <circle cx="97" cy="54" r="7" fill="#e8c39a" />
        <ellipse cx="60" cy="58" rx="37" ry="35" fill="#9c7355" />
        <path d="M34 50 Q34 32 60 32 Q86 32 86 50 Q86 66 74 72 Q86 84 72 90 Q60 94 48 90 Q34 84 46 72 Q34 66 34 50Z" fill="#f0d7b6" />
        <circle cx="47" cy="54" r="3.8" fill="#33241a" />
        <circle cx="73" cy="54" r="3.8" fill="#33241a" />
        <ellipse cx="54" cy="69" rx="2.8" ry="3.6" fill="#b98a5f" />
        <ellipse cx="66" cy="69" rx="2.8" ry="3.6" fill="#b98a5f" />
        <path d="M48 80q12 8 24 0" stroke="#8a5a3b" stroke-width="2.6" fill="none" stroke-linecap="round" />
        <circle cx="38" cy="68" r="5" fill="#f6a8b8" opacity=".6" />
        <circle cx="82" cy="68" r="5" fill="#f6a8b8" opacity=".6" />
        <ellipse cx="28" cy="96" rx="13" ry="8" fill="#8a6248" />
        <ellipse cx="92" cy="96" rx="13" ry="8" fill="#8a6248" />
        <path d="M21 92v7M28 91v8M35 92v7M85 92v7M92 91v8M99 92v7" stroke="#65452e" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 鸡 -->
      <svg class="fa fa-zodiac-rooster fa-hide-tablet" data-zodiac="rooster" viewBox="0 0 120 104" focusable="false">
        <circle cx="44" cy="22" r="10" fill="#e53935" />
        <circle cx="60" cy="16" r="11" fill="#e53935" />
        <circle cx="76" cy="22" r="10" fill="#e53935" />
        <ellipse cx="60" cy="62" rx="35" ry="33" fill="#fffaf0" />
        <path d="M28 56 Q40 48 44 62 Q36 74 26 68Z" fill="#f2c14e" opacity=".8" />
        <path d="M92 56 Q80 48 76 62 Q84 74 94 68Z" fill="#f2c14e" opacity=".8" />
        <circle cx="45" cy="54" r="3.8" fill="#33241a" />
        <circle cx="75" cy="54" r="3.8" fill="#33241a" />
        <path d="M46 64 L74 64 L60 80Z" fill="#f59e2e" />
        <path d="M46 64 L74 64 L60 71Z" fill="#f7b955" />
        <ellipse cx="50" cy="84" rx="6" ry="9" fill="#e53935" />
        <ellipse cx="70" cy="84" rx="6" ry="9" fill="#e53935" />
        <circle cx="34" cy="68" r="5.5" fill="#f6a8b8" opacity=".75" />
        <circle cx="86" cy="68" r="5.5" fill="#f6a8b8" opacity=".75" />
        <path d="M28 90v8M20 98h16M92 90v8M84 98h16" stroke="#f59e2e" stroke-width="3.4" stroke-linecap="round" />
      </svg>

      <!-- 狗 -->
      <svg class="fa fa-zodiac-dog" data-zodiac="dog" viewBox="0 0 120 104" focusable="false">
        <ellipse cx="27" cy="56" rx="13" ry="24" fill="#8a5a3b" transform="rotate(14 27 56)" />
        <ellipse cx="93" cy="56" rx="13" ry="24" fill="#8a5a3b" transform="rotate(-14 93 56)" />
        <ellipse cx="60" cy="60" rx="36" ry="34" fill="#d9a066" />
        <path d="M74 32 Q92 42 86 60 Q74 56 72 42 Q72 34 74 32Z" fill="#b9835a" />
        <ellipse cx="60" cy="76" rx="18" ry="14" fill="#fff3e0" />
        <circle cx="44" cy="56" r="3.8" fill="#33241a" />
        <circle cx="76" cy="56" r="3.8" fill="#33241a" />
        <ellipse cx="60" cy="70" rx="6.5" ry="4.8" fill="#33241a" />
        <path d="M52 82q8 6 16 0l-2 10q-6 4-12 0z" fill="#f28ba0" />
        <circle cx="33" cy="70" r="5.5" fill="#f6a8b8" opacity=".7" />
        <circle cx="87" cy="70" r="5.5" fill="#f6a8b8" opacity=".7" />
        <ellipse cx="28" cy="96" rx="12" ry="8" fill="#fff3e0" />
        <ellipse cx="92" cy="96" rx="12" ry="8" fill="#fff3e0" />
        <path d="M23 92v7M30 91v8M87 91v8M94 92v7" stroke="#d9a066" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 猪 -->
      <svg class="fa fa-zodiac-pig" data-zodiac="pig" viewBox="0 0 120 104" focusable="false">
        <path d="M34 40 Q24 16 46 20 Q44 36 34 40Z" fill="#f4a7b9" />
        <path d="M86 40 Q96 16 74 20 Q76 36 86 40Z" fill="#f4a7b9" />
        <path d="M36 34 Q31 23 42 24 Q41 32 36 34Z" fill="#f8cdd6" />
        <path d="M84 34 Q89 23 78 24 Q79 32 84 34Z" fill="#f8cdd6" />
        <ellipse cx="60" cy="62" rx="37" ry="33" fill="#f8bbcb" />
        <circle cx="44" cy="56" r="3.8" fill="#40262e" />
        <circle cx="76" cy="56" r="3.8" fill="#40262e" />
        <ellipse cx="60" cy="74" rx="16" ry="12" fill="#f78fb0" />
        <ellipse cx="54" cy="74" rx="3.2" ry="4.6" fill="#d95f86" />
        <ellipse cx="66" cy="74" rx="3.2" ry="4.6" fill="#d95f86" />
        <path d="M52 88q8 5 16 0" stroke="#d95f86" stroke-width="2.4" fill="none" stroke-linecap="round" />
        <circle cx="33" cy="70" r="6" fill="#f28ba0" opacity=".65" />
        <circle cx="87" cy="70" r="6" fill="#f28ba0" opacity=".65" />
        <ellipse cx="28" cy="96" rx="12" ry="8" fill="#f4a7b9" />
        <ellipse cx="92" cy="96" rx="12" ry="8" fill="#f4a7b9" />
        <path d="M28 90v10M92 90v10" stroke="#d95f86" stroke-width="2.4" stroke-linecap="round" />
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

const rootRef = ref<HTMLElement | null>(null);
const visible = ref(false);
let observer: IntersectionObserver | null = null;

onMounted(() => {
  const el = rootRef.value;
  if (!el || typeof IntersectionObserver === 'undefined') {
    visible.value = true;
    return;
  }
  // 页脚接近视口（提前 320px）才渲染生肖 SVG，首屏零负担；
  // 容器高度已预留，渲染前后无布局抖动。
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        visible.value = true;
        observer?.disconnect();
        observer = null;
      }
    },
    { rootMargin: '320px 0px' },
  );
  observer.observe(el);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});
</script>

<style scoped>
.footer-animals {
  /* 预留高度：生肖头在页脚上边缘之上、爪子垂到边缘之下（负 margin 压住 border-top） */
  height: clamp(60px, 7.2vw, 92px);
  width: 100%;
  max-width: 1240px;
  margin: 26px auto -15px;
  padding: 0 16px;
  box-sizing: border-box;
  pointer-events: none;
  user-select: none;
  position: relative;
  z-index: 1;
}
.footer-animals-row {
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: clamp(1px, .6vw, 8px);
  animation: fa-in .45s ease both;
}
.fa {
  flex: 1 1 0;
  min-width: 0;
  height: 100%;
  width: 0; /* flex 等分宽度，避免 SVG 固有宽高比撑出容器（移动端猪被挤出） */
  overflow: visible;
  filter: drop-shadow(0 2px 2px rgba(60, 45, 30, .12));
  transform-origin: 50% 100%;
  animation: fa-bob 3.6s ease-in-out infinite;
}
/* 错开浮动节奏，避免整排同步上下 */
.fa:nth-child(2) { animation-delay: .3s; }
.fa:nth-child(3) { animation-delay: .6s; }
.fa:nth-child(4) { animation-delay: .9s; }
.fa:nth-child(5) { animation-delay: 1.2s; }
.fa:nth-child(6) { animation-delay: 1.5s; }
.fa:nth-child(7) { animation-delay: .15s; }
.fa:nth-child(8) { animation-delay: .45s; }
.fa:nth-child(9) { animation-delay: .75s; }
.fa:nth-child(10) { animation-delay: 1.05s; }
.fa:nth-child(11) { animation-delay: 1.35s; }
.fa:nth-child(12) { animation-delay: 1.65s; }

@keyframes fa-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
@keyframes fa-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 平板：隐藏牛/蛇/羊/鸡，其余 8 只（鼠虎兔龙马猴狗猪）放大排列 */
@media (max-width: 720px) {
  .fa-hide-tablet { display: none; }
}
/* 移动端：再隐藏虎/猴，只留鼠/兔/龙/马/狗/猪 6 只，高度收小，不遮内容 */
@media (max-width: 480px) {
  .footer-animals {
    height: clamp(52px, 16vw, 66px);
    margin-top: 18px;
    margin-bottom: -12px;
    padding: 0 10px;
  }
  .fa-hide-mobile { display: none; }
}

/* 深色模式：降亮度与饱和度、投影转深，融入深色底不刺眼 */
:global(.portal-wrapper.portal-dark .footer-animals .fa) {
  filter: brightness(.88) saturate(.88) drop-shadow(0 2px 3px rgba(0, 0, 0, .45));
}

@media (prefers-reduced-motion: reduce) {
  .footer-animals-row,
  .fa {
    animation: none !important;
  }
}
</style>
