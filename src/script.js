const navbar = document.querySelector("body > header > div");
const navLinks = [...document.querySelectorAll("[data-nav-section]")];
const navSections = navLinks
  .map((link) => document.getElementById(link.dataset.navSection))
  .filter(Boolean);
const navIndicator = document.querySelector(".site-nav-underline");
const desktopNav = window.matchMedia("(min-width: 48rem)");

let frame = 0;
let navRevealTimer = 0;
let navNeedsMeasure = false;
let currentNavLink = null;

const NAV_REVEAL_DELAY = 320;

// The desktop nav marks the current section with one shared underline. Both
// its offset and width are measured from the active link so the two words
// animate into each other instead of the underline fading out and back in.
const moveNavIndicator = (link, remeasure) => {
  if (!navIndicator || !desktopNav.matches) return;
  if (!remeasure && link === currentNavLink) return;

  currentNavLink = link;
  navIndicator.style.setProperty("--nav-underline-x", `${link.offsetLeft}px`);
  navIndicator.style.setProperty("--nav-underline-w", `${link.offsetWidth}px`);
  navIndicator.classList.add("is-positioned");
};

const setCurrentSection = (remeasure = false) => {
  if (!navSections.length) return;

  // Treat the section crossing the top quarter of the viewport as current.
  // Default to the first link so the condensed bar is never fully collapsed.
  const probe =
    (navbar?.getBoundingClientRect().bottom ?? 0) + window.innerHeight * 0.25;
  let current = navSections[0];

  for (const section of navSections) {
    if (section.getBoundingClientRect().top <= probe) current = section;
  }

  // Short final sections may never reach the probe, so pin the last one at
  // the bottom of the page.
  if (
    window.innerHeight + window.scrollY >=
    document.documentElement.scrollHeight - 2
  ) {
    current = navSections[navSections.length - 1];
  }

  for (const link of navLinks) {
    const active = link.dataset.navSection === current.id;
    link.classList.toggle("is-current", active);

    if (active) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  const activeLink = navLinks.find(
    (link) => link.dataset.navSection === current.id,
  );

  if (activeLink) moveNavIndicator(activeLink, remeasure);
};

const updateNavbar = () => {
  frame = 0;

  if (!navbar) return;

  const scrolled = window.scrollY > 25;

  navbar.classList.toggle("scrolled", scrolled);

  if (!scrolled) {
    window.clearTimeout(navRevealTimer);
    navRevealTimer = 0;
    navbar.classList.remove("nav-ready");
  } else if (!navRevealTimer && !navbar.classList.contains("nav-ready")) {
    // Wait for the wordmark to fold before the links appear; otherwise the
    // bar has to fit the full title and the section nav at the same time.
    navRevealTimer = window.setTimeout(() => {
      navRevealTimer = 0;
      navbar.classList.add("nav-ready");
    }, NAV_REVEAL_DELAY);
  }

  setCurrentSection(navNeedsMeasure);
  navNeedsMeasure = false;
};

// Coalesce scroll events into one update per frame.
const onScroll = () => {
  if (frame) return;

  frame = requestAnimationFrame(updateNavbar);
};

window.addEventListener("scroll", onScroll, {
  passive: true,
});

// A resize changes the nav's layout, so force the underline to re-measure even
// when the current section stays the same.
window.addEventListener(
  "resize",
  () => {
    navNeedsMeasure = true;
    onScroll();
  },
  { passive: true },
);

updateNavbar();

// Late webfont swaps change the label widths the underline is measured from.
document.fonts?.ready.then(() => {
  navNeedsMeasure = true;
  onScroll();
});

const dust = document.querySelector(".dust");
const tones = ["var(--dust-fine)", "var(--dust-soft)", "var(--dust-accent)"];
const random = (min, max) => min + Math.random() * (max - min);

const createDust = () => {
  const particles = Array.from({ length: 80 }, () => {
    const particle = document.createElement("span");
    const duration = random(8, 18);
    const properties = {
      "--x": `${random(0, 100).toFixed(2)}vw`,
      "--y": `${random(0, 110).toFixed(2)}vh`,
      "--dx": `${random(-24, 24).toFixed(1)}px`,
      "--drift": `${random(120, 280).toFixed(1)}px`,
      "--size": `${random(1, 3.5).toFixed(2)}px`,
      "--alpha": random(0.5, 1).toFixed(2),
      "--glow": `${random(6, 16).toFixed(1)}px`,
      "--tone": tones[Math.floor(Math.random() * tones.length)],
      "--duration": `${duration.toFixed(1)}s`,
      // Start partway through the cycle so the field is populated immediately.
      "--delay": `-${random(0, duration).toFixed(1)}s`,
    };

    for (const [name, value] of Object.entries(properties)) {
      particle.style.setProperty(name, value);
    }

    return particle;
  });

  dust.append(...particles);
};

if (dust) {
  createDust();

  // Nothing is visible in a background tab, so stop the field entirely.
  document.addEventListener("visibilitychange", () => {
    dust.classList.toggle("is-paused", document.hidden);
  });
}

// Ambient glow follows the pointer in the z-0 layer, behind the cards.
const cursorGlow = document.querySelector(".cursor-glow");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let glowFrame = 0;
let glowX = window.innerWidth / 2;
let glowY = window.innerHeight / 2;

const setGlowPosition = () => {
  cursorGlow.style.setProperty("--glow-x", `${glowX}px`);
  cursorGlow.style.setProperty("--glow-y", `${glowY}px`);
};

const paintGlow = () => {
  glowFrame = 0;
  setGlowPosition();
};

const hideGlow = () => cursorGlow.classList.remove("is-visible");

const onPointerMove = (event) => {
  if (
    !finePointer.matches ||
    reducedMotion.matches ||
    event.pointerType === "touch"
  ) {
    return;
  }

  const appearing = !cursorGlow.classList.contains("is-visible");
  glowX = event.clientX;
  glowY = event.clientY;
  cursorGlow.classList.add("is-visible");

  // Place the glow before it fades in; subsequent moves are coalesced into
  // one style write per frame.
  if (appearing) setGlowPosition();
  else if (!glowFrame) glowFrame = requestAnimationFrame(paintGlow);
};

if (cursorGlow) {
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", hideGlow);
  window.addEventListener("blur", hideGlow);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hideGlow();
  });
}

// The fanned project screenshots open their full-size image in a modal.
const lightbox = document.querySelector("#screenshot-lightbox");
const lightboxImage = lightbox?.querySelector("img");
const lightboxCaption = lightbox?.querySelector("figcaption span");

for (const card of document.querySelectorAll("[data-lightbox]")) {
  card.addEventListener("click", () => {
    const image = card.querySelector("img");
    if (!lightbox || !lightboxImage || !image) return;

    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    if (lightboxCaption) lightboxCaption.textContent = image.alt;
    lightbox.showModal();
  });
}

lightbox?.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});

// Rotate one featured project through the large slot every 30 seconds.
const projects = document.querySelector("#projects");
const projectCards = [...document.querySelectorAll("[data-project-card]")];
const projectSlots = projectCards.map((card) =>
  card.closest("[data-project-slot]"),
);
const rotationControls = document.querySelector(
  "[data-project-rotation-controls]",
);
const rotationToggle = document.querySelector("[data-project-rotation-toggle]");
const rotationPrev = document.querySelector("[data-project-rotation-prev]");
const rotationNext = document.querySelector("[data-project-rotation-next]");

const ROTATION_MS = 15_000;
const FLIP_MS = 700;

let featured = 0;
let rotationElapsed = 0;
let rotationLastTick = 0;
let rotationFrame = 0;
let rotationPaused = reducedMotion.matches;
let rotationInView = false;
let rotationHovered = false;
let rotationFocused = false;
let rotationAnimating = false;

const canRotate = () =>
  !rotationPaused &&
  !rotationHovered &&
  !rotationFocused &&
  rotationInView &&
  !document.hidden &&
  !lightbox?.open &&
  !rotationAnimating;

const setProgress = (value) => {
  const fill = projectCards[featured]?.querySelector(
    "[data-rotation-progress-fill]",
  );

  if (fill) fill.style.transform = `scaleX(${value})`;
};

const resetProgress = () => {
  rotationElapsed = 0;
  rotationLastTick = 0;

  projectCards.forEach((card) => {
    const fill = card.querySelector("[data-rotation-progress-fill]");
    if (fill) fill.style.transform = "scaleX(0)";
  });
};

// Accumulate only the time the rotation is actually allowed to run, so the
// bar freezes with every pause and reaching the end triggers the next card.
const rotationTick = (now) => {
  rotationFrame = 0;

  if (!canRotate()) {
    rotationLastTick = 0;
    return;
  }

  if (rotationLastTick) rotationElapsed += now - rotationLastTick;
  rotationLastTick = now;

  const progress = Math.min(rotationElapsed / ROTATION_MS, 1);
  setProgress(progress);

  if (progress >= 1) {
    resetProgress();
    rotateProjects(1);
    return;
  }

  rotationFrame = requestAnimationFrame(rotationTick);
};

const syncRotation = () => {
  if (!canRotate()) {
    if (rotationFrame) cancelAnimationFrame(rotationFrame);

    rotationFrame = 0;
    rotationLastTick = 0;
    return;
  }

  if (!rotationFrame) rotationFrame = requestAnimationFrame(rotationTick);
};

const updateRotationToggle = () => {
  if (!rotationToggle) return;

  const icon = rotationToggle.querySelector("i");
  const label = rotationPaused
    ? "Resume project rotation"
    : "Pause project rotation";

  rotationToggle.setAttribute("aria-pressed", String(rotationPaused));
  rotationToggle.setAttribute("aria-label", label);
  rotationToggle.title = label;

  if (!icon) return;

  icon.classList.toggle("fi-rr-pause", !rotationPaused);
  icon.classList.toggle("fi-rr-play", rotationPaused);
};

const clearFlip = (card) => {
  card.classList.remove("is-flipping");
  card.style.removeProperty("transform");
  card.style.removeProperty("transition");
  card.style.removeProperty("transform-origin");
  card.style.removeProperty("will-change");
};

const animateFlip = (before) => {
  const after = projectCards.map((card) => card.getBoundingClientRect());

  projectCards.forEach((card, index) => {
    const start = before[index];
    const end = after[index];
    const dx = start.left - end.left;
    const dy = start.top - end.top;
    const sx = end.width ? start.width / end.width : 1;
    const sy = end.height ? start.height / end.height : 1;

    card.classList.add("is-flipping");
    card.style.transformOrigin = "top left";
    card.style.transition = "none";
    card.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
  });

  // Commit the inverse transform before easing every card back to identity.
  void projects.offsetWidth;

  projectCards.forEach((card) => {
    card.style.transition = `transform ${FLIP_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    card.style.transform = "none";
  });

  window.setTimeout(() => {
    projectCards.forEach(clearFlip);
    rotationAnimating = false;
    syncRotation();
  }, FLIP_MS + 50);
};

const setProjectOrder = () => {
  projectSlots.forEach((slot, index) => {
    if (!slot) return;

    slot.style.order = String(
      ((index - featured + projectSlots.length) % projectSlots.length) + 1,
    );
    slot.dataset.featured = String(index === featured);
  });
};

const rotateProjects = (direction = 1) => {
  if (rotationAnimating || projectCards.length < 2) {
    syncRotation();
    return;
  }

  const before = projectCards.map((card) => card.getBoundingClientRect());
  featured = (featured + direction + projectCards.length) % projectCards.length;
  resetProgress();
  setProjectOrder();

  if (reducedMotion.matches) {
    syncRotation();
    return;
  }

  rotationAnimating = true;
  animateFlip(before);
  syncRotation();
};

if (projects && projectCards.length && projectSlots.every(Boolean)) {
  setProjectOrder();
  updateRotationToggle();
  rotationControls?.removeAttribute("hidden");

  rotationToggle?.addEventListener("click", () => {
    rotationPaused = !rotationPaused;
    updateRotationToggle();
    syncRotation();
  });

  rotationPrev?.addEventListener("click", () => rotateProjects(-1));
  rotationNext?.addEventListener("click", () => rotateProjects(1));

  if (finePointer.matches) {
    projectSlots.forEach((slot) => {
      slot.addEventListener("pointerenter", () => {
        rotationHovered = true;
        syncRotation();
      });
      slot.addEventListener("pointerleave", () => {
        rotationHovered = false;
        syncRotation();
      });
    });
  }

  projectSlots.forEach((slot) => {
    slot.addEventListener("focusin", () => {
      rotationFocused = true;
      syncRotation();
    });
    slot.addEventListener("focusout", (event) => {
      if (slot.contains(event.relatedTarget)) return;

      rotationFocused = false;
      syncRotation();
    });
  });

  document.addEventListener("visibilitychange", syncRotation);
  lightbox?.addEventListener("close", syncRotation);

  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) {
      rotationPaused = true;
      updateRotationToggle();
      projectCards.forEach(clearFlip);
      rotationAnimating = false;
    }

    syncRotation();
  });

  window.addEventListener("resize", () => {
    if (!rotationAnimating) return;

    projectCards.forEach(clearFlip);
    rotationAnimating = false;
    syncRotation();
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        rotationInView = entry.isIntersecting;
        syncRotation();
      },
      { threshold: 0.05 },
    );

    observer.observe(projects);
  } else {
    rotationInView = true;
    syncRotation();
  }
}
