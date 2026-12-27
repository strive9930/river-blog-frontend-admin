<template>
  <!--
    页脚趴边动物（原创手绘 SVG，无任何外部图片素材）：
    鳄鱼 / 老虎 / 水獭 / 柯基 / 兔子 / 猩猩 / 奶牛 / 猫咪 一排趴在页脚上边缘。
    - 透明背景、pointer-events:none，纯装饰 aria-hidden，不拦截点击、不进无障碍树；
    - 占位高度固定（clamp），IntersectionObserver 接近视口才渲染 SVG，懒加载且无布局抖动；
    - 响应式：窄屏隐藏部分动物，剩下的自动放大，不挤压不变形；
    - 深色模式：整体降亮度/饱和度并加柔和投影，融入深色底；
    - prefers-reduced-motion 时关闭浮动动画。
  -->
  <div ref="rootRef" class="footer-animals" aria-hidden="true">
    <div v-if="visible" class="footer-animals-row">
      <!-- 鳄鱼 -->
      <svg class="fa fa-croc" viewBox="0 0 120 104" focusable="false">
        <path d="M38 30 L46 16 L54 29 L62 15 L70 29 L78 17 L84 31 Q60 22 38 30Z" fill="#3f9e57" />
        <ellipse cx="60" cy="56" rx="43" ry="31" fill="#5cb872" />
        <circle cx="41" cy="34" r="11" fill="#5cb872" />
        <circle cx="79" cy="34" r="11" fill="#5cb872" />
        <circle cx="41" cy="33" r="6.5" fill="#fff" />
        <circle cx="79" cy="33" r="6.5" fill="#fff" />
        <circle cx="41" cy="34" r="3" fill="#22301f" />
        <circle cx="79" cy="34" r="3" fill="#22301f" />
        <rect x="26" y="60" width="68" height="25" rx="12.5" fill="#84cf96" />
        <circle cx="44" cy="68" r="2.4" fill="#2f7a44" />
        <circle cx="76" cy="68" r="2.4" fill="#2f7a44" />
        <path d="M34 84 L40 84 L37 91Z M50 85 L56 85 L53 92Z M66 85 L72 85 L69 92Z M81 84 L87 84 L84 91Z" fill="#fff" />
        <circle cx="30" cy="56" r="5" fill="#f6a8b8" opacity=".65" />
        <circle cx="90" cy="56" r="5" fill="#f6a8b8" opacity=".65" />
        <ellipse cx="27" cy="96" rx="13" ry="8" fill="#4aa964" />
        <ellipse cx="93" cy="96" rx="13" ry="8" fill="#4aa964" />
        <path d="M22 92v7M29 91v8M88 91v8M95 92v7" stroke="#2f7a44" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 老虎 -->
      <svg class="fa fa-tiger" viewBox="0 0 120 104" focusable="false">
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
        <ellipse cx="28" cy="96" rx="13" ry="8" fill="#f59e4c" />
        <ellipse cx="92" cy="96" rx="13" ry="8" fill="#f59e4c" />
        <path d="M23 92v7M30 91v8M87 91v8M94 92v7" stroke="#8a4b16" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 水獭 -->
      <svg class="fa fa-otter fa-hide-tablet" viewBox="0 0 120 104" focusable="false">
        <circle cx="29" cy="38" r="10" fill="#7a543c" />
        <circle cx="91" cy="38" r="10" fill="#7a543c" />
        <circle cx="29" cy="38" r="4.5" fill="#c9a37e" />
        <circle cx="91" cy="38" r="4.5" fill="#c9a37e" />
        <ellipse cx="60" cy="58" rx="38" ry="35" fill="#8a6248" />
        <ellipse cx="60" cy="70" rx="24" ry="19" fill="#e8d3b5" />
        <circle cx="45" cy="52" r="3.6" fill="#2b1d14" />
        <circle cx="75" cy="52" r="3.6" fill="#2b1d14" />
        <ellipse cx="60" cy="64" rx="7" ry="5" fill="#3a2a1e" />
        <path d="M60 69v4M60 73q-5 5-10 2M60 73q5 5 10 2" stroke="#6b4a33" stroke-width="2.4" fill="none" stroke-linecap="round" />
        <path d="M30 66l-12-2M31 72l-12 2M90 66l12-2M89 72l12 2" stroke="#d9c3a5" stroke-width="2" stroke-linecap="round" />
        <circle cx="36" cy="66" r="5" fill="#f6a8b8" opacity=".55" />
        <circle cx="84" cy="66" r="5" fill="#f6a8b8" opacity=".55" />
        <ellipse cx="28" cy="96" rx="13" ry="8" fill="#7a543c" />
        <ellipse cx="92" cy="96" rx="13" ry="8" fill="#7a543c" />
        <path d="M23 92v7M30 91v8M87 91v8M94 92v7" stroke="#54382a" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 柯基 -->
      <svg class="fa fa-corgi" viewBox="0 0 120 104" focusable="false">
        <path d="M28 44 L22 8 L50 26Z" fill="#e8a15c" />
        <path d="M92 44 L98 8 L70 26Z" fill="#e8a15c" />
        <path d="M31 36 L28 17 L44 27Z" fill="#f6c6c6" />
        <path d="M89 36 L92 17 L76 27Z" fill="#f6c6c6" />
        <ellipse cx="60" cy="60" rx="37" ry="34" fill="#eda964" />
        <path d="M60 28 Q70 44 68 62 Q66 82 60 92 Q54 82 52 62 Q50 44 60 28Z" fill="#fff6ea" />
        <ellipse cx="60" cy="76" rx="17" ry="13" fill="#fff6ea" />
        <circle cx="44" cy="56" r="3.8" fill="#33241a" />
        <circle cx="76" cy="56" r="3.8" fill="#33241a" />
        <ellipse cx="60" cy="70" rx="6.5" ry="4.8" fill="#33241a" />
        <path d="M52 82q8 6 16 0l-2 9q-6 4-12 0z" fill="#f28ba0" />
        <circle cx="33" cy="70" r="5.5" fill="#f6a8b8" opacity=".7" />
        <circle cx="87" cy="70" r="5.5" fill="#f6a8b8" opacity=".7" />
        <ellipse cx="28" cy="96" rx="13" ry="8" fill="#fff6ea" />
        <ellipse cx="92" cy="96" rx="13" ry="8" fill="#fff6ea" />
        <path d="M23 92v7M30 91v8M87 91v8M94 92v7" stroke="#d99a5b" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 兔子 -->
      <svg class="fa fa-rabbit" viewBox="0 0 120 104" focusable="false">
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
        <ellipse cx="28" cy="96" rx="13" ry="8" fill="#f1ede6" />
        <ellipse cx="92" cy="96" rx="13" ry="8" fill="#f1ede6" />
        <path d="M23 92v7M30 91v8M87 91v8M94 92v7" stroke="#cfc4b2" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 猩猩 -->
      <svg class="fa fa-gorilla fa-hide-tablet" viewBox="0 0 120 104" focusable="false">
        <circle cx="24" cy="56" r="11" fill="#4a4a55" />
        <circle cx="96" cy="56" r="11" fill="#4a4a55" />
        <circle cx="24" cy="56" r="5" fill="#8d8578" />
        <circle cx="96" cy="56" r="5" fill="#8d8578" />
        <ellipse cx="60" cy="58" rx="38" ry="36" fill="#55555f" />
        <path d="M34 46 Q60 30 86 46 Q88 66 78 80 Q60 94 42 80 Q32 66 34 46Z" fill="#cbb59a" />
        <path d="M38 48 Q60 38 82 48" stroke="#3d3d46" stroke-width="6" fill="none" stroke-linecap="round" />
        <circle cx="47" cy="56" r="3.6" fill="#2b2118" />
        <circle cx="73" cy="56" r="3.6" fill="#2b2118" />
        <ellipse cx="53" cy="70" rx="3.4" ry="4.4" fill="#8a7156" />
        <ellipse cx="67" cy="70" rx="3.4" ry="4.4" fill="#8a7156" />
        <path d="M50 82q10 6 20 0" stroke="#8a7156" stroke-width="2.6" fill="none" stroke-linecap="round" />
        <circle cx="38" cy="72" r="5" fill="#f6a8b8" opacity=".5" />
        <circle cx="82" cy="72" r="5" fill="#f6a8b8" opacity=".5" />
        <ellipse cx="27" cy="96" rx="14" ry="8.5" fill="#4a4a55" />
        <ellipse cx="93" cy="96" rx="14" ry="8.5" fill="#4a4a55" />
        <path d="M21 92v7M28 91v8M35 92v7M85 92v7M92 91v8M99 92v7" stroke="#2f2f37" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 奶牛 -->
      <svg class="fa fa-cow" viewBox="0 0 120 104" focusable="false">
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
        <circle cx="34" cy="70" r="5" fill="#f6a8b8" opacity=".6" />
        <circle cx="86" cy="70" r="5" fill="#f6a8b8" opacity=".6" />
        <ellipse cx="28" cy="96" rx="13" ry="8" fill="#4a4a55" />
        <ellipse cx="92" cy="96" rx="13" ry="8" fill="#4a4a55" />
        <path d="M60 88v0M28 90v10M92 90v10" stroke="#2f2f37" stroke-width="2" stroke-linecap="round" />
      </svg>

      <!-- 猫咪 -->
      <svg class="fa fa-cat" viewBox="0 0 120 104" focusable="false">
        <path d="M30 42 L26 14 L52 30Z" fill="#8fa3b8" />
        <path d="M90 42 L94 14 L68 30Z" fill="#8fa3b8" />
        <path d="M33 36 L31 21 L45 30Z" fill="#f6b8c6" />
        <path d="M87 36 L89 21 L75 30Z" fill="#f6b8c6" />
        <ellipse cx="60" cy="62" rx="37" ry="33" fill="#a7bacd" />
        <path d="M48 34v9M60 32v10M72 34v9" stroke="#71879e" stroke-width="4" stroke-linecap="round" />
        <ellipse cx="60" cy="76" rx="16" ry="12" fill="#eef3f8" />
        <circle cx="45" cy="60" r="3.8" fill="#26303a" />
        <circle cx="75" cy="60" r="3.8" fill="#26303a" />
        <path d="M55 71h10l-5 6z" fill="#f28ba0" />
        <path d="M60 77v3M60 80q-5 5-10 2M60 80q5 5 10 2" stroke="#71879e" stroke-width="2.4" fill="none" stroke-linecap="round" />
        <path d="M28 70l-14-3M29 77l-14 2M92 70l14-3M91 77l14 2" stroke="#71879e" stroke-width="2" stroke-linecap="round" />
        <circle cx="35" cy="73" r="5.5" fill="#f6a8b8" opacity=".7" />
        <circle cx="85" cy="73" r="5.5" fill="#f6a8b8" opacity=".7" />
        <ellipse cx="28" cy="96" rx="13" ry="8" fill="#eef3f8" />
        <ellipse cx="92" cy="96" rx="13" ry="8" fill="#eef3f8" />
        <path d="M23 92v7M30 91v8M87 91v8M94 92v7" stroke="#a7bacd" stroke-width="2" stroke-linecap="round" />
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
  // 页脚接近视口（提前 320px）才渲染动物 SVG，首屏零负担；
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
  /* 预留高度：动物头在页脚上边缘之上、爪子垂到边缘之下（负 margin 压住 border-top） */
  height: clamp(58px, 9vw, 92px);
  max-width: 1200px;
  margin: 26px auto -15px;
  padding: 0 20px;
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
  gap: clamp(2px, 1.2vw, 14px);
  animation: fa-in .45s ease both;
}
.fa {
  flex: 1 1 0;
  min-width: 0;
  height: 100%;
  width: auto;
  overflow: visible;
  filter: drop-shadow(0 2px 2px rgba(60, 45, 30, .12));
  transform-origin: 50% 100%;
  animation: fa-bob 3.6s ease-in-out infinite;
}
/* 错开浮动节奏，避免整排同步上下 */
.fa:nth-child(2) { animation-delay: .45s; }
.fa:nth-child(3) { animation-delay: .9s; }
.fa:nth-child(4) { animation-delay: 1.35s; }
.fa:nth-child(5) { animation-delay: .25s; }
.fa:nth-child(6) { animation-delay: 1.1s; }
.fa:nth-child(7) { animation-delay: .7s; }
.fa:nth-child(8) { animation-delay: 1.6s; }

@keyframes fa-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
@keyframes fa-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 平板：隐藏水獭/猩猩，其余 6 只放大 */
@media (max-width: 860px) {
  .fa-hide-tablet { display: none; }
}
/* 移动端：只留老虎/柯基/兔子/奶牛/猫咪 5 只，高度收小，不遮内容 */
@media (max-width: 560px) {
  .footer-animals {
    height: clamp(52px, 17vw, 68px);
    margin-top: 18px;
    margin-bottom: -12px;
    padding: 0 12px;
  }
  .fa-croc { display: none; }
}

/* 深色模式：降亮度与饱和度、投影转深，融入深色底不刺眼 */
:global(.portal-wrapper.portal-dark) .fa {
  filter: brightness(.88) saturate(.88) drop-shadow(0 2px 3px rgba(0, 0, 0, .45));
}

@media (prefers-reduced-motion: reduce) {
  .footer-animals-row,
  .fa {
    animation: none !important;
  }
}
</style>
