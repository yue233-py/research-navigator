<template>
  <div id="app" :class="{ 'depth-entering': isEntering }">
    <!-- 加载动画 -->
    <LoadingOverlay 
      :is-visible="pageLoader.isLoading.value"
      :loading-text="pageLoader.loadingText.value"
      :progress="pageLoader.progress.value"
    />
    
    <!-- 背景 -->
    <div class="background" @animationend.self="isEntering = false"></div>
    <div v-if="isEntering" class="depth-veil" aria-hidden="true"></div>
    
    <!-- 右上角时间地点组件 -->
    <TimeLocationWidget />
    
    <!-- 主要内容 -->
    <div class="container">
      <!-- 标题 -->
      <header class="header">
        <h1 style="color: black; opacity: 0.4;">个人自由导航平台</h1>
        <p class="subtitle">Research Navigation Platform</p>
      </header>

      <!-- 顶部导航 -->
      <NavigationHeader class="depth-navigation" />

      <!-- 搜索框 -->
      <SearchBox class="depth-search" />

      <!-- 工具分类区域 -->
      <div class="content">
        <CategorySection 
          v-for="(category, index) in categories"
          :key="category.id"
          :category="category"
          class="depth-section"
          :style="{ '--focus-delay': `${500 + Math.min(index, 2) * 100}ms` }"
        />
      </div>
    </div>
    <FooterNotice />
  </div>
</template>

<script>
import NavigationHeader from './components/NavigationHeader.vue'
import SearchBox from './components/SearchBox.vue'
import CategorySection from './components/CategorySection.vue'
import TimeLocationWidget from './components/TimeLocationWidget.vue'
import LoadingOverlay from './components/LoadingOverlay.vue'
import FooterNotice from './components/FooterNotice.vue'
import { navigationData } from './data/navigationData.js'
import { usePageLoader } from './composables/usePageLoader.js'

export default {
  name: 'App',
  components: {
    NavigationHeader,
    SearchBox,
    CategorySection,
    TimeLocationWidget,
    LoadingOverlay,
    FooterNotice
  },
  setup() {
    const pageLoader = usePageLoader({
      autoHideDelay: 2000,    // 2秒后自动隐藏
      showMinDuration: 1200   // 最少显示1.2秒
    })
    return { pageLoader }
  },
  data() {
    return {
      categories: navigationData,
      isEntering: true
    }
  },
  mounted() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.isEntering = false
    }
  },
  beforeUnmount() {
    // 清理计时器
    this.pageLoader.cleanup()
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif;
  line-height: 1.6;
  color: #333;
}
/* 适用于 Chrome, Safari, 新版 Edge 等 Webkit 内核的浏览器 */
body::-webkit-scrollbar {
  display: none;
}
#app {
  min-height: 100vh;
  position: relative;
}

.background {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-image: 
    linear-gradient(rgba(240, 242, 245, 0.3), rgba(250, 251, 252, 0.85)),
    url('./assets/image/background-image.webp');
  background-size: cover, cover;
  background-position: center, center;
  background-repeat: no-repeat, no-repeat;
  z-index: -1;
}


.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.header {
  text-align: center;
  margin-bottom: 40px;
  padding-top: 30px;
}

.header h1 {
  color: #1a2332;
  font-size: 2.2rem;
  font-weight: 500;
  margin-bottom: 8px;
  letter-spacing: 1px;
}

.subtitle {
  color: #64748b;
  font-size: 1rem;
  font-weight: 300;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.content {
  margin-top: 30px;
  display: flex;
  flex-direction: column;
  gap: 30px;
}

/* One entrance per page mount; every layer settles within three seconds. */
.depth-entering {
  --focus-duration: 3000ms;
  --focus-ease: cubic-bezier(0.19, 1, 0.22, 1);
  overflow-x: clip;
}

.depth-entering .background {
  animation: depth-background var(--focus-duration) var(--focus-ease) both;
}

.depth-veil {
  position: fixed;
  inset: 0;
  z-index: 10;
  pointer-events: none;
  background: #f0f2f5;
  animation: depth-veil 2200ms var(--focus-ease) both;
}

.depth-entering :is(.header, .depth-navigation, .depth-search, .depth-section) {
  --focus-blur: 5px;
  --focus-scale: 1.035;
  --focus-offset: 18px;
  transform-origin: center top;
  animation: depth-content calc(var(--focus-duration) - var(--focus-delay))
    var(--focus-ease) var(--focus-delay) both;
}

.depth-entering .header {
  --focus-delay: 160ms;
  --focus-scale: 1.04;
  --focus-offset: 0px;
}

.depth-entering .depth-navigation {
  --focus-delay: 320ms;
  --focus-blur: 4px;
  --focus-scale: 1;
  --focus-offset: 0px;
}

.depth-entering .depth-search {
  --focus-delay: 400ms;
  --focus-blur: 4px;
  --focus-scale: 1.025;
  --focus-offset: 10px;
}

/* Keep offscreen sections inexpensive instead of blurring the entire long page. */
.depth-entering .depth-section:nth-child(n + 3) {
  --focus-blur: 0px;
  --focus-scale: 1;
}

.depth-entering .footer-notice {
  animation: depth-footer 2400ms var(--focus-ease) 600ms both;
}

@keyframes depth-background {
  from { transform: scale(1.09); filter: blur(8px); }
  to { transform: none; filter: none; }
}

@keyframes depth-content {
  from {
    opacity: 0;
    transform: translateY(var(--focus-offset)) scale(var(--focus-scale));
    filter: blur(var(--focus-blur));
  }
  to { opacity: 1; transform: none; filter: none; }
}

@keyframes depth-veil {
  from { opacity: 0.8; }
  to { opacity: 0; }
}

@keyframes depth-footer {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .depth-entering :is(.background, .header, .depth-navigation, .depth-search, .depth-section, .footer-notice) {
    animation: none;
  }

  .depth-veil { display: none; }
}

@media (max-width: 768px) {
  .header h1 {
    font-size: 1.8rem;
  }
  
  .subtitle {
    font-size: 0.9rem;
  }
  
  .container {
    padding: 15px;
  }
}
</style>
/* Footer adjustments: ensure page content doesn't get hidden by fixed notice */
@media (max-width: 768px) {
  .container {
    padding-bottom: 52px; /* leave space on small screens */
  }
}
