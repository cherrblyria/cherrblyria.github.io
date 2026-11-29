const navbar = document.querySelector("body > header > div");

let frame = 0;

const updateNavbar = () => {
  frame = 0;

  if (!navbar) return;

  navbar.classList.toggle("scrolled", window.scrollY > 25);
};

// Coalesce scroll events into one update per frame.
const onScroll = () => {
  if (frame) return;

  frame = requestAnimationFrame(updateNavbar);
};

window.addEventListener("scroll", onScroll, {
  passive: true,
});

updateNavbar();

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
