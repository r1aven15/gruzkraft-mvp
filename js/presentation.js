(function () {
  "use strict";

  const slides = Array.from(document.querySelectorAll(".deck-slide"));
  if (!slides.length) return;

  const progress = document.getElementById("deckProgress");
  const counter = document.getElementById("deckCounter");
  const dotsRoot = document.getElementById("deckDots");
  const prev = document.getElementById("deckPrev");
  const next = document.getElementById("deckNext");
  const fullscreen = document.getElementById("deckFullscreen");
  let current = 0;

  const pad = (n) => String(n).padStart(2, "0");

  const dots = slides.map((slide, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", "Слайд " + (index + 1) + ": " + (slide.dataset.title || ""));
    dot.addEventListener("click", () => show(index));
    dotsRoot.appendChild(dot);
    return dot;
  });

  function show(index, updateHash) {
    current = Math.max(0, Math.min(slides.length - 1, index));
    slides.forEach((slide, i) => {
      const active = i === current;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", active ? "false" : "true");
      if (active) slide.scrollTop = 0;
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === current);
      dot.setAttribute("aria-current", i === current ? "step" : "false");
    });
    if (progress) progress.style.width = ((current + 1) / slides.length) * 100 + "%";
    if (counter) counter.textContent = pad(current + 1) + " / " + pad(slides.length);
    if (updateHash !== false) {
      history.replaceState(null, "", "#" + (current + 1));
    }
  }

  function nextSlide() {
    show(current === slides.length - 1 ? 0 : current + 1);
  }

  function prevSlide() {
    show(current === 0 ? slides.length - 1 : current - 1);
  }

  if (prev) prev.addEventListener("click", prevSlide);
  if (next) next.addEventListener("click", nextSlide);

  if (fullscreen) {
    fullscreen.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === " ") {
      event.preventDefault();
      nextSlide();
    }
    if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      prevSlide();
    }
    if (event.key === "Home") {
      event.preventDefault();
      show(0);
    }
    if (event.key === "End") {
      event.preventDefault();
      show(slides.length - 1);
    }
  });

  let touchStartX = 0;
  document.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0].clientX;
  }, { passive: true });

  document.addEventListener("touchend", (event) => {
    const delta = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(delta) < 55) return;
    if (delta < 0) nextSlide();
    else prevSlide();
  }, { passive: true });

  const fromHash = Number(location.hash.replace("#", ""));
  show(Number.isFinite(fromHash) && fromHash > 0 ? fromHash - 1 : 0, false);
})();
