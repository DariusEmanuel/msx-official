<script setup>
import { useTemplateRef } from "vue";

const arrowRef = useTemplateRef("arrowRef");

function onArrowClick() {
  window.scrollBy({
    top: 600,
    left: 0,
    behavior: "smooth",
  });
  if (arrowRef.value) {
    arrowRef.value.classList.add("parallax__arrow--fade-out");
    setTimeout(() => {
      arrowRef.value?.classList.add("parallax__arrow--hidden");
    }, 500);
  }
}
</script>

<template>
  <div class="parallax">
    <div class="parallax__background" aria-hidden="true"></div>

    <div class="parallax__content">
      <img
        class="parallax__logo"
        src="../assets/msx-logo.png"
        alt=""
        draggable="false"
      />
      <h1 class="parallax__title">Matei Sax Official</h1>

      <button
        ref="arrowRef"
        type="button"
        class="parallax__arrow arrow parallax__arrow--bounce"
        aria-label="Scroll to content"
        @click="onArrowClick"
      >
        <span class="fa fa-arrow-down fa-2x" aria-hidden="true"></span>
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.parallax {
  position: relative;
  width: 100%;
  /* svh is stable while the iOS URL bar shows/hides. dvh resizes the hero
     on every scroll, which recrops background-size: cover (looks like zoom)
     and fights reverse-direction drags. */
  height: 100vh;
  height: 100svh;
  min-height: 100svh;
  max-height: 100svh;
  touch-action: manipulation;

  &__background {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background-image: url("../assets/hero/ATS_6029.JPG");
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    background-attachment: scroll;
  }

  &__content {
    position: absolute;
    inset: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    pointer-events: none;
  }

  &__logo {
    width: 240px;
    margin: 0 auto;
    pointer-events: none;
  }

  &__title {
    font-size: 2rem;
    color: white;
  }
}

.parallax__arrow {
  position: absolute;
  top: 80%;
  width: 50px;
  height: 50px;
  padding: 0;
  border: 0;
  background: transparent;
  color: white;
  cursor: pointer;
  pointer-events: auto;
  -webkit-tap-highlight-color: transparent;
  transition: opacity 0.9s ease-out, transform 0.9s ease-out;

  &--bounce {
    animation: bounce 2s infinite;
  }

  &--fade-out {
    opacity: 0;
    transform: translateY(20px);
    pointer-events: none;
  }

  &--hidden {
    visibility: hidden;
  }
}

@media (pointer: coarse), (prefers-reduced-motion: reduce) {
  .parallax__arrow--bounce {
    animation: none;
  }
}

@keyframes bounce {
  0%,
  20%,
  50%,
  80%,
  100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-30px);
  }
  60% {
    transform: translateY(-15px);
  }
}
</style>
