<script setup lang="ts">
import { useImagesStore } from "@/stores/imagesStore";
import { computed, onMounted, onUnmounted, ref } from "vue";

const imagesStore = useImagesStore();

const items = computed(() => imagesStore.collaborations);

const marqueeRef = ref<HTMLDivElement | null>(null);
const trackRef = ref<HTMLDivElement | null>(null);
const groupRef = ref<HTMLDivElement | null>(null);
const isDragging = ref(false);

let rafId: number | null = null;
let lastTs = 0;
let offsetPx = 0; // how far we've translated (to the left)
let contentWidth = 0; // width of one full set of items

let dragStartX = 0;
let dragStartY = 0;
let dragStartOffset = 0;
let dragPointerId: number | null = null;
let dragAxis: "undecided" | "x" | "y" = "undecided";
const DRAG_AXIS_THRESHOLD = 8;

const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

let isInView = true;
let isTabVisible = true;
let io: IntersectionObserver | null = null;

function measure() {
  const el = groupRef.value;
  if (!el) return;
  // Measure a single set's width (includes the padding-right "gap" to the next set).
  contentWidth = Math.max(1, el.scrollWidth);
  offsetPx = ((offsetPx % contentWidth) + contentWidth) % contentWidth;
}

function step(ts: number) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(50, ts - lastTs);
  lastTs = ts;

  // Auto speed (px/sec). Tune as needed.
  const speed = 40;
  if (!isDragging.value) {
    offsetPx += (speed * dt) / 1000;
    if (offsetPx >= contentWidth) offsetPx -= contentWidth;
  }

  const el = trackRef.value;
  if (el) {
    el.style.transform = `translate3d(${-offsetPx}px, 0, 0)`;
  }

  rafId = requestAnimationFrame(step);
}

function start() {
  if (prefersReducedMotion) return;
  if (rafId) return;
  lastTs = 0;
  rafId = requestAnimationFrame(step);
}

function stop() {
  if (!rafId) return;
  cancelAnimationFrame(rafId);
  rafId = null;
  lastTs = 0;
}

function updateRunningState() {
  if (prefersReducedMotion) return;
  if (isInView && isTabVisible) start();
  else stop();
}

function resetDrag(pointerId?: number) {
  const el = trackRef.value;
  if (el && pointerId != null) {
    try {
      el.releasePointerCapture?.(pointerId);
    } catch {
      /* already released */
    }
  }
  isDragging.value = false;
  dragPointerId = null;
  dragAxis = "undecided";
}

function onPointerDown(e: PointerEvent) {
  // Touch/pen must not capture — a reverse-direction drag on the marquee
  // would otherwise eat the page scroll. Drag-to-scrub is mouse only.
  if (e.pointerType !== "mouse") return;
  if (e.button !== 0) return;
  const el = trackRef.value;
  if (!el) return;

  dragStartX = e.clientX;
  dragStartY = e.clientY;
  dragStartOffset = offsetPx;
  dragPointerId = e.pointerId;
  dragAxis = "undecided";

  // Mouse can capture immediately. Touch must wait for axis lock so a
  // vertical swipe over the marquee still scrolls the page.
  if (e.pointerType === "mouse") {
    isDragging.value = true;
    el.setPointerCapture?.(e.pointerId);
  }
}

function onPointerMove(e: PointerEvent) {
  if (dragPointerId !== e.pointerId) return;

  const dx = e.clientX - dragStartX;
  const dy = e.clientY - dragStartY;

  if (dragAxis === "undecided") {
    if (Math.abs(dx) < DRAG_AXIS_THRESHOLD && Math.abs(dy) < DRAG_AXIS_THRESHOLD) {
      return;
    }
    dragAxis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (dragAxis === "y") {
      // Vertical intent: let the page scroll. Do not capture the pointer.
      dragPointerId = null;
      return;
    }
    isDragging.value = true;
    trackRef.value?.setPointerCapture?.(e.pointerId);
  }

  if (dragAxis !== "x") return;

  offsetPx = dragStartOffset - dx;

  // Wrap while dragging.
  if (contentWidth > 0) {
    offsetPx = ((offsetPx % contentWidth) + contentWidth) % contentWidth;
  }
}

function onPointerUp(e: PointerEvent) {
  if (dragPointerId !== e.pointerId && !isDragging.value) return;
  resetDrag(e.pointerId);
}

function onResize() {
  measure();
}

function onVisibilityChange() {
  isTabVisible = document.visibilityState === "visible";
  updateRunningState();
}

onMounted(() => {
  // Wait a tick for images/fonts layout to settle.
  setTimeout(() => {
    measure();
    updateRunningState();
  }, 0);
  window.addEventListener("resize", onResize, { passive: true });

  document.addEventListener("visibilitychange", onVisibilityChange);

  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isInView = !!entry?.isIntersecting;
        updateRunningState();
      },
      // Start/stop a bit before it enters/leaves viewport.
      { root: null, threshold: 0, rootMargin: "200px 0px" }
    );
    if (marqueeRef.value) io.observe(marqueeRef.value);
  }
});

onUnmounted(() => {
  stop();
  window.removeEventListener("resize", onResize);

  document.removeEventListener("visibilitychange", onVisibilityChange);

  if (io) {
    io.disconnect();
    io = null;
  }
});
</script>
<template>
  <div class="collaborations">
    <div class="collaborations__subtitle">
      Matei Sax: Over 100+ Music Industry Collaborations and Counting
    </div>
    <div class="collaborations__logos">
      <div
        ref="marqueeRef"
        class="collaborations__marquee"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <div
          ref="trackRef"
          class="collaborations__track"
          :class="{ 'is-dragging': isDragging }"
        >
          <!-- First set (measured) -->
          <div ref="groupRef" class="collaborations__group collaborations__group--first">
            <div
              v-for="({ url, alt, text }, index) in items"
              :key="`a-${index}`"
              class="collaborations__item"
            >
              <img :src="url" :alt="alt" loading="lazy" @load="measure" />
              <p>{{ text }}</p>
            </div>
          </div>

          <!-- Second set (duplicate for seamless wrap) -->
          <div class="collaborations__group" aria-hidden="true">
            <div
              v-for="({ url, alt, text }, index) in items"
              :key="`b-${index}`"
              class="collaborations__item"
            >
              <img :src="url" :alt="alt" loading="lazy" />
              <p>{{ text }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.collaborations {
  &__subtitle {
    margin: 40px 0 10px;
    font-size: 1.1rem;
  }

  &__logos {
    overflow: hidden;
    padding: 30px 0;
    position: relative;
  }

  &__logos::before,
  &__logos::after {
    position: absolute;
    top: 0;
    width: 50px;
    height: 100%;
    content: "";
    z-index: 2;
    pointer-events: none;
  }

  &__logos::before {
    left: 0;
    background: linear-gradient(to left, rgba(255, 255, 255, 0), #181818);
  }

  &__logos::after {
    right: 0;
    background: linear-gradient(to right, rgba(255, 255, 255, 0), #181818);
  }

  &__marquee {
    width: 100%;
    overflow: hidden;
    cursor: grab;
    user-select: none;
  }

  &__marquee:active {
    cursor: grabbing;
  }

  &__track {
    display: flex;
    align-items: center;
    will-change: transform;
    transform: translate3d(0, 0, 0);
  }

  &__group {
    display: flex;
    align-items: center;
    gap: 40px;
    flex: 0 0 auto;
  }

  /* This padding becomes the "gap" between the duplicated sets and is included in the measured width */
  &__group--first {
    padding-right: 40px;
  }

  &__track.is-dragging {
    cursor: grabbing;
  }

  &__item {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 4px 0;
    > img {
      height: 50px;
      border-radius: 50%;
      opacity: 0.8;
      image-rendering: optimizeQuality;
    }
    > p {
      font-size: 0.85rem;
      opacity: 0.85;
      white-space: nowrap;
    }
  }
}
</style>
