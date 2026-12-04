<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import type { Image } from "@/stores/imagesStore";

type SwiperBreakpoints = Record<number, { slidesPerView: number }>;

interface ImageSwiperProps {
  images: Image[];
  breakpoints?: SwiperBreakpoints;
  fillContainer?: boolean;
}

const defaultBreakpoints = {
  480: { slidesPerView: 1.2 },
  640: { slidesPerView: 2 },
  768: { slidesPerView: 3 },
  1024: { slidesPerView: 4 },
} satisfies SwiperBreakpoints;

const props = defineProps<ImageSwiperProps>();

const spaceBetween = 10;
const scrollerRef = ref<HTMLDivElement | null>(null);
const activeIndex = ref(0);
const slidesPerView = ref(1);

const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

const slideStyle = computed(() => ({
  flex: `0 0 calc((100% - ${(slidesPerView.value - 1) * spaceBetween}px) / ${slidesPerView.value})`,
  marginRight: `${spaceBetween}px`,
}));

let autoplayId: ReturnType<typeof setInterval> | null = null;
let resumeId: ReturnType<typeof setTimeout> | null = null;
let io: IntersectionObserver | null = null;
let isInView = true;

let mouseDragging = false;
let mouseStartX = 0;
let mouseStartScroll = 0;

function updateSlidesPerView() {
  const bps: SwiperBreakpoints = props.breakpoints ?? defaultBreakpoints;
  let next = 1;
  for (const width of Object.keys(bps)
    .map(Number)
    .sort((a, b) => a - b)) {
    if (window.innerWidth >= width) {
      next = bps[width].slidesPerView;
    }
  }
  slidesPerView.value = next;
}

function slideWidth() {
  const scroller = scrollerRef.value;
  const slide = scroller?.querySelector<HTMLElement>(".carousel__slide");
  if (!scroller || !slide) return 0;
  return slide.getBoundingClientRect().width + spaceBetween;
}

function nearestIndex() {
  const scroller = scrollerRef.value;
  const width = slideWidth();
  if (!scroller || width <= 0) return 0;
  const max = Math.max(0, props.images.length - 1);
  return Math.min(max, Math.max(0, Math.round(scroller.scrollLeft / width)));
}

function goTo(index: number, behavior: ScrollBehavior = "auto") {
  const scroller = scrollerRef.value;
  const width = slideWidth();
  if (!scroller || width <= 0) return;
  const max = Math.max(0, props.images.length - 1);
  const next = ((index % (max + 1)) + (max + 1)) % (max + 1);
  scroller.scrollTo({ left: next * width, behavior });
  activeIndex.value = next;
}

function goNext() {
  const max = Math.max(0, props.images.length - 1);
  const current = nearestIndex();
  goTo(current >= max ? 0 : current + 1);
}

function onScroll() {
  activeIndex.value = nearestIndex();
}

function stopAutoplay() {
  if (autoplayId) {
    clearInterval(autoplayId);
    autoplayId = null;
  }
}

function startAutoplay() {
  stopAutoplay();
  if (prefersReducedMotion || props.images.length < 2 || !isInView) return;
  autoplayId = setInterval(goNext, 2500);
}

function pauseAutoplayTemporarily() {
  stopAutoplay();
  if (resumeId) clearTimeout(resumeId);
  resumeId = setTimeout(() => {
    startAutoplay();
  }, 4000);
}

function onMouseDown(e: PointerEvent) {
  if (e.pointerType !== "mouse" || e.button !== 0) return;
  const scroller = scrollerRef.value;
  if (!scroller) return;
  mouseDragging = true;
  mouseStartX = e.clientX;
  mouseStartScroll = scroller.scrollLeft;
  scroller.setPointerCapture(e.pointerId);
  pauseAutoplayTemporarily();
}

function onMouseMove(e: PointerEvent) {
  if (!mouseDragging) return;
  const scroller = scrollerRef.value;
  if (!scroller) return;
  scroller.scrollLeft = mouseStartScroll - (e.clientX - mouseStartX);
}

function onMouseUp(e: PointerEvent) {
  if (!mouseDragging) return;
  mouseDragging = false;
  const scroller = scrollerRef.value;
  try {
    scroller?.releasePointerCapture(e.pointerId);
  } catch {
    /* already released */
  }
  goTo(nearestIndex());
}

onMounted(() => {
  updateSlidesPerView();
  window.addEventListener("resize", updateSlidesPerView, { passive: true });

  const scroller = scrollerRef.value;
  if (scroller && "IntersectionObserver" in window) {
    io = new IntersectionObserver(
      (entries) => {
        isInView = !!entries[0]?.isIntersecting;
        if (isInView) startAutoplay();
        else stopAutoplay();
      },
      { threshold: 0.2 }
    );
    io.observe(scroller);
  } else {
    startAutoplay();
  }
});

onUnmounted(() => {
  stopAutoplay();
  if (resumeId) clearTimeout(resumeId);
  window.removeEventListener("resize", updateSlidesPerView);
  io?.disconnect();
});
</script>

<template>
  <div :class="['carousel', { 'carousel--fill': props.fillContainer }]">
    <div
      ref="scrollerRef"
      class="carousel__scroller"
      @scroll.passive="onScroll"
      @pointerdown="onMouseDown"
      @pointermove="onMouseMove"
      @pointerup="onMouseUp"
      @pointercancel="onMouseUp"
      @touchstart.passive="pauseAutoplayTemporarily"
    >
      <div
        v-for="({ url, alt }, index) in props.images"
        :key="index"
        class="carousel__slide"
        :style="slideStyle"
      >
        <img :src="url" :alt="alt" class="carousel__image" draggable="false" />
      </div>
    </div>

    <div v-if="props.images.length > 1" class="carousel__dots" role="tablist">
      <button
        v-for="(_, index) in props.images"
        :key="index"
        type="button"
        class="carousel__dot"
        :class="{ 'carousel__dot--active': index === activeIndex }"
        :aria-label="`Go to image ${index + 1}`"
        @click="goTo(index); pauseAutoplayTemporarily()"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.carousel {
  width: 100%;
  height: 100%;
  position: relative;
}

.carousel__scroller {
  display: flex;
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scroll-behavior: auto;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  cursor: grab;
  user-select: none;

  &::-webkit-scrollbar {
    display: none;
  }

  &:active {
    cursor: grabbing;
  }
}

.carousel__slide {
  box-sizing: border-box;
  scroll-snap-align: start;
  flex-shrink: 0;

  &:last-child {
    margin-right: 0 !important;
  }
}

.carousel__image {
  display: block;
  width: 100%;
  object-fit: contain;
  max-height: 280px;
  -webkit-user-drag: none;
  user-select: none;
  pointer-events: none;
}

.carousel__dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  padding-top: 10px;
}

.carousel__dot {
  width: 8px;
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  cursor: pointer;

  &--active {
    background: rgb(148, 148, 148);
  }
}

.carousel--fill {
  .carousel__scroller,
  .carousel__slide {
    height: 100%;
  }

  .carousel__image {
    height: 100%;
    max-height: none;
    object-fit: cover;
  }

  .carousel__dots {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 10px;
    padding-top: 0;
    z-index: 1;
  }
}

@media (min-width: 1024px) {
  .carousel__image {
    max-height: 360px;
  }

  .carousel--fill .carousel__image {
    max-height: none;
  }
}
</style>
