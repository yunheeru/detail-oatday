(() => {
  const carousel = document.querySelector("[data-carousel]");
  if (!(carousel instanceof HTMLElement)) return;

  const slides = [...carousel.querySelectorAll("[data-slide]")];
  const dots = [...carousel.querySelectorAll("[data-go-to]")];
  const counter = carousel.querySelector(".hero-count");
  const currentNumber = carousel.querySelector("[data-current]");
  const totalNumber = carousel.querySelector("[data-total]");

  if (
    slides.length < 2
    || dots.length !== slides.length
    || !(counter instanceof HTMLElement)
    || !(currentNumber instanceof HTMLElement)
    || !(totalNumber instanceof HTMLElement)
  ) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Effect options: "fade" (crossfade), "slide" (horizontal drift), or "zoom" (scale in).
  const slideEffect = "slide";
  carousel.dataset.effect = slideEffect;
  let activeIndex = 0;
  let timer;

  const stopAutoplay = () => {
    window.clearInterval(timer);
    timer = undefined;
  };

  const showSlide = (index) => {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === activeIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      dots[slideIndex].setAttribute("aria-current", String(active));
    });
    currentNumber.textContent = String(activeIndex + 1).padStart(2, "0");
    totalNumber.textContent = String(slides.length).padStart(2, "0");
  };

  const syncAutoplay = () => {
    stopAutoplay();
    if (document.hidden || reducedMotion) return;
    timer = window.setInterval(() => showSlide(activeIndex + 1), 6000);
  };

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      showSlide(Number(dot.dataset.goTo));
      syncAutoplay();
    });
  });
  carousel.addEventListener("keydown", (event) => {
    let targetIndex;
    if (event.key === "ArrowLeft") targetIndex = activeIndex - 1;
    else if (event.key === "ArrowRight") targetIndex = activeIndex + 1;
    else if (event.key === "Home") targetIndex = 0;
    else if (event.key === "End") targetIndex = slides.length - 1;
    else return;

    event.preventDefault();
    showSlide(targetIndex);
    syncAutoplay();
  });

  let dragStart;
  carousel.addEventListener("pointerdown", (event) => {
    if (
      event.button !== 0
      || !event.isPrimary
      || !(event.target instanceof Element)
      || !event.target.closest("[data-slide]")
    ) return;
    dragStart = { x: event.clientX, y: event.clientY };
  });
  carousel.addEventListener("pointerup", (event) => {
    if (!dragStart) return;
    const deltaX = event.clientX - dragStart.x;
    const deltaY = event.clientY - dragStart.y;
    dragStart = undefined;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    showSlide(activeIndex + (deltaX < 0 ? 1 : -1));
    syncAutoplay();
  });
  carousel.addEventListener("pointercancel", () => {
    dragStart = undefined;
  });
  carousel.addEventListener("pointerleave", () => {
    dragStart = undefined;
  });
  document.addEventListener("visibilitychange", syncAutoplay);

  showSlide(0);
  syncAutoplay();
})();

(() => {
  const carousel = document.querySelector(".ritual-grid");
  const section = carousel?.closest(".rituals");
  if (!(carousel instanceof HTMLElement) || !(section instanceof HTMLElement)) return;

  const cards = [...carousel.querySelectorAll(".ritual-card")];
  if (cards.length < 2) return;

  const mobileLayout = window.matchMedia("(max-width: 600px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let sectionVisible = false;
  let pointerDown = false;
  let pointerInside = false;
  let focusInside = false;
  let timer;

  const stopAutoplay = () => {
    window.clearTimeout(timer);
    timer = undefined;
  };

  const currentCardIndex = () => {
    const carouselLeft = carousel.getBoundingClientRect().left;
    let closestIndex = 0;
    let closestDistance = Infinity;

    cards.forEach((card, index) => {
      const distance = Math.abs(card.getBoundingClientRect().left - carouselLeft);
      if (distance < closestDistance) {
        closestIndex = index;
        closestDistance = distance;
      }
    });

    return closestIndex;
  };

  const advance = () => {
    const nextCard = cards[(currentCardIndex() + 1) % cards.length];
    const carouselLeft = carousel.getBoundingClientRect().left;
    const nextLeft = carousel.scrollLeft + nextCard.getBoundingClientRect().left - carouselLeft;
    carousel.scrollTo({ left: nextLeft, behavior: "smooth" });
  };

  const syncAutoplay = () => {
    stopAutoplay();
    if (
      !mobileLayout.matches
      || reducedMotion.matches
      || !sectionVisible
      || pointerDown
      || pointerInside
      || focusInside
      || document.hidden
    ) return;

    timer = window.setTimeout(() => {
      advance();
      syncAutoplay();
    }, 6000);
  };

  const observer = new IntersectionObserver(([entry]) => {
    sectionVisible = entry.isIntersecting;
    syncAutoplay();
  });
  observer.observe(section);

  carousel.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    pointerInside = true;
    syncAutoplay();
  });
  carousel.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    pointerInside = false;
    syncAutoplay();
  });
  carousel.addEventListener("pointerdown", () => {
    pointerDown = true;
    syncAutoplay();
  });
  window.addEventListener("pointerup", () => {
    if (!pointerDown) return;
    pointerDown = false;
    syncAutoplay();
  });
  window.addEventListener("pointercancel", () => {
    if (!pointerDown) return;
    pointerDown = false;
    syncAutoplay();
  });
  carousel.addEventListener("focusin", () => {
    focusInside = true;
    syncAutoplay();
  });
  carousel.addEventListener("focusout", (event) => {
    if (!carousel.contains(event.relatedTarget)) {
      focusInside = false;
      syncAutoplay();
    }
  });
  document.addEventListener("visibilitychange", syncAutoplay);
  mobileLayout.addEventListener("change", syncAutoplay);
  reducedMotion.addEventListener("change", syncAutoplay);
})();

const reducedFaqMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll(".faq-list details").forEach((details) => {
  const summary = details.querySelector("summary");
  const answer = details.querySelector(".faq-answer");

  if (!(summary instanceof HTMLElement) || !(answer instanceof HTMLElement)) {
    console.error("FAQ item is missing its summary or answer container.", details);
    return;
  }

  let animation;
  let targetOpen = details.open;
  answer.style.height = details.open ? "auto" : "0px";
  answer.style.opacity = details.open ? "1" : "0";

  summary.addEventListener("click", (event) => {
    event.preventDefault();
    const opening = !targetOpen;
    const currentHeight = answer.getBoundingClientRect().height;
    const currentOpacity = Number.parseFloat(window.getComputedStyle(answer).opacity);

    if (animation) animation.cancel();
    targetOpen = opening;
    if (opening) details.open = true;

    answer.style.height = `${currentHeight}px`;
    answer.style.opacity = String(currentOpacity);
    animation = answer.animate(
      [
        { height: `${currentHeight}px`, opacity: currentOpacity },
        { height: `${opening ? answer.scrollHeight : 0}px`, opacity: opening ? 1 : 0 },
      ],
      {
        duration: reducedFaqMotion ? 0 : 360,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both",
      },
    );
    animation.onfinish = () => {
      answer.style.height = opening ? "auto" : "0px";
      answer.style.opacity = opening ? "1" : "0";
      if (!opening) details.open = false;
      animation = undefined;
    };
  });
});

let roastingPanelIndex = 0;
let roastingTransitionActive = false;
let fullpageActiveAnchor = window.location.hash.slice(1) || "top";
let fullpageTransitioning = false;
let wheelGestureConsumed = false;
let wheelGestureTimer;
let lastWheelTime = 0;
let keyboardGestureConsumed = false;

const lockWheelGesture = () => {
  wheelGestureConsumed = true;
  window.clearTimeout(wheelGestureTimer);
  wheelGestureTimer = window.setTimeout(() => {
    wheelGestureConsumed = false;
  }, 250);
};

if (typeof window.gsap === "undefined" || typeof window.ScrollTrigger === "undefined") {
  console.error("GSAP or ScrollTrigger could not be loaded from its CDN.");
} else {
  window.gsap.registerPlugin(window.ScrollTrigger);
  const roastingMotion = window.gsap.matchMedia();
  roastingMotion.add("(max-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
    const timeline = window.gsap.timeline({
      scrollTrigger: {
        trigger: ".roasting",
        start: "top top",
        end: () => `+=${window.innerHeight}`,
        scrub: 0.8,
        pin: true,
        pinReparent: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    timeline.to(".roasting-track", { xPercent: -50, ease: "none" });
  });
}

const roastingTrack = document.querySelector(".roasting-track");
if (roastingTrack instanceof HTMLElement && typeof window.gsap !== "undefined") {
  const moveRoastingPanel = (nextPanelIndex) => {
    if (roastingTransitionActive || nextPanelIndex === roastingPanelIndex) return;

    roastingTransitionActive = true;
    window.gsap.to(roastingTrack, {
      xPercent: nextPanelIndex === 1 ? -50 : 0,
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.85,
      ease: "power2.inOut",
      overwrite: true,
      onComplete: () => {
        roastingPanelIndex = nextPanelIndex;
        roastingTransitionActive = false;
      },
    });
  };

  const consumeRoastingGesture = (event, direction) => {
    if (
      window.innerWidth <= 768
      || fullpageTransitioning
      || fullpageActiveAnchor !== "roasting"
    ) return false;

    const nextPanelIndex = direction > 0 ? 1 : 0;
    if (!roastingTransitionActive && nextPanelIndex === roastingPanelIndex) return false;

    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "wheel") lockWheelGesture();
    moveRoastingPanel(nextPanelIndex);
    return true;
  };

  window.addEventListener("wheel", (event) => {
    if (window.innerWidth <= 768) return;
    lastWheelTime = performance.now();
    if (fullpageTransitioning || wheelGestureConsumed) {
      event.preventDefault();
      event.stopImmediatePropagation();
      lockWheelGesture();
      return;
    }

    if (event.deltaY) consumeRoastingGesture(event, Math.sign(event.deltaY));
  }, { capture: true, passive: false });

  window.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const direction = ["ArrowDown", "PageDown", " "].includes(event.key)
      ? 1
      : ["ArrowUp", "PageUp"].includes(event.key)
        ? -1
        : 0;
    if (!direction) return;

    if (window.innerWidth > 768 && (fullpageTransitioning || keyboardGestureConsumed)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    if (window.innerWidth > 768) keyboardGestureConsumed = true;
    consumeRoastingGesture(event, direction);
  }, true);
  window.addEventListener("keyup", (event) => {
    if (["ArrowDown", "PageDown", " ", "ArrowUp", "PageUp"].includes(event.key)) {
      keyboardGestureConsumed = false;
    }
  }, true);

  let touchStartY;
  let touchGestureConsumed = false;
  window.addEventListener("touchstart", (event) => {
    touchGestureConsumed = false;
    touchStartY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
  }, { capture: true, passive: true });
  window.addEventListener("touchmove", (event) => {
    if (window.innerWidth <= 768) return;
    if (touchStartY === undefined || event.touches.length !== 1) return;

    const nextY = event.touches[0].clientY;
    const deltaY = touchStartY - nextY;
    if (Math.abs(deltaY) < 12) return;

    if (fullpageTransitioning || touchGestureConsumed) {
      event.preventDefault();
      event.stopImmediatePropagation();
      touchGestureConsumed = true;
    } else if (consumeRoastingGesture(event, Math.sign(deltaY))) {
      touchGestureConsumed = true;
    }
    touchStartY = nextY;
  }, { capture: true, passive: false });
  window.addEventListener("touchend", () => {
    touchStartY = undefined;
    touchGestureConsumed = false;
  }, true);
  window.addEventListener("touchcancel", () => {
    touchStartY = undefined;
    touchGestureConsumed = false;
  }, true);
}

const resetRoastingPanel = () => {
  if (
    !(roastingTrack instanceof HTMLElement)
    || typeof window.gsap === "undefined"
  ) return;

  window.gsap.killTweensOf(roastingTrack);
  window.gsap.set(roastingTrack, { xPercent: 0 });
  roastingPanelIndex = 0;
  roastingTransitionActive = false;
};

document.addEventListener("click", (event) => {
  if (
    window.innerWidth <= 768
    || !(event.target instanceof Element)
    || !event.target.closest('#fp-nav a[href="#roasting"]')
  ) return;

  resetRoastingPanel();
  window.clearTimeout(wheelGestureTimer);
  wheelGestureConsumed = false;
  lastWheelTime = 0;
}, true);

const fullPageLicense = document.querySelector('meta[name="fullpage-license-key"]')?.content.trim();

if (typeof window.fullpage !== "function") {
  console.error("fullPage.js could not be loaded from its CDN.");
} else if (fullPageLicense) {
  new window.fullpage("#fullpage", {
    licenseKey: fullPageLicense,
    anchors: ["top", "story", "ingredients", "roasting", "ritual", "nutrition", "closing", "footer"],
    sectionSelector: ".page-section",
    navigation: true,
    navigationPosition: "right",
    navigationTooltips: ["오트데이", "우리의 약속", "좋은 재료", "천천히 굽기", "즐기는 방법", "영양 밸런스", "보관과 FAQ", "브랜드 정보"],
    showActiveTooltip: true,
    scrollingSpeed: 850,
    easingcss3: "cubic-bezier(0.4, 0, 0.2, 1)",
    autoScrolling: true,
    fitToSection: true,
    scrollBar: false,
    fixedElements: ".sample-notice, .site-header",
    normalScrollElements: ".nutrition-table-wrap, .faq-list details",
    responsiveWidth: 768,
    responsiveHeight: 780,
    verticalCentered: false,
    onLeave() {
      fullpageTransitioning = true;
      lockWheelGesture();
    },
    afterLoad(origin, destination) {
      fullpageActiveAnchor = destination.anchor;
      fullpageTransitioning = false;
      if (performance.now() - lastWheelTime < 250) lockWheelGesture();
    },
    credits: { enabled: false },
  });
} else if (!fullPageLicense) {
  console.warn("fullPage.js is inactive until its commercial license key is added to the page metadata.");
}
