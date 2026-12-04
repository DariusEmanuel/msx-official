/**
 * Safari waits for every non-passive `touchmove` on document/window before it
 * will scroll. Vueform (Sortable) and Swiper register exactly that, which
 * eats reverse-direction drags. Force those listeners to be passive so
 * `preventDefault()` is ignored and native scrolling stays in charge.
 * Element-level listeners (inputs, carousels) are left alone.
 */
function installNativeScrollGuard() {
  if (typeof EventTarget === "undefined" || typeof document === "undefined") {
    return;
  }

  const originalAdd = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ) {
    const isDocumentRoot =
      this === document ||
      this === window ||
      this === document.documentElement ||
      this === document.body;

    if (type === "touchmove" && isDocumentRoot) {
      const next: AddEventListenerOptions =
        typeof options === "boolean"
          ? { capture: options, passive: true }
          : { ...(options ?? {}), passive: true };
      return originalAdd.call(this, type, listener, next);
    }

    return originalAdd.call(this, type, listener, options);
  };
}

installNativeScrollGuard();
