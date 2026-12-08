const $buttons = document.querySelectorAll("button");
const $heroTitle = document.querySelector(".hero-title");
const $heroSub = document.querySelector(".hero-sub");

const hasMouse = window.matchMedia("(pointer: fine)").matches;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const CLICKABLE = "button, a";
const MAGNET = 0.3;

const makeCursorLight = () => {
  const $light = document.createElement("div");
  $light.className = "cursor-light";
  $light.setAttribute("aria-hidden", "true");
  document.body.appendChild($light);

  const moveX = gsap.quickTo($light, "x", { duration: 0.7, ease: "power3.out" });
  const moveY = gsap.quickTo($light, "y", { duration: 0.7, ease: "power3.out" });

  window.addEventListener("pointermove", (event) => {
    moveX(event.clientX);
    moveY(event.clientY);
  });

  document.addEventListener("pointerover", (event) => {
    if (event.target.closest(CLICKABLE)) {
      gsap.to($light, { scale: 2.2, opacity: 0.55, duration: 0.4 });
    }
  });
  document.addEventListener("pointerout", (event) => {
    if (event.target.closest(CLICKABLE)) {
      gsap.to($light, { scale: 1, opacity: 1, duration: 0.4 });
    }
  });

  document.documentElement.addEventListener("mouseleave", () => gsap.to($light, { opacity: 0, duration: 0.3 }));
  document.documentElement.addEventListener("mouseenter", () => gsap.to($light, { opacity: 1, duration: 0.3 }));
};

const makeMagnetic = () => {
  $buttons.forEach(($button) => {
    const moveX = gsap.quickTo($button, "x", { duration: 0.5, ease: "power3.out" });
    const moveY = gsap.quickTo($button, "y", { duration: 0.5, ease: "power3.out" });

    $button.addEventListener("pointermove", (event) => {
      const box = $button.getBoundingClientRect();
      moveX((event.clientX - (box.left + box.width / 2)) * MAGNET);
      moveY((event.clientY - (box.top + box.height / 2)) * MAGNET);
    });

    $button.addEventListener("pointerleave", () => {
      gsap.to($button, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.4)" });
    });
  });
};

const makeHeroDepth = () => {
  const layers = [
    { $element: $heroTitle, depth: 14 },
    { $element: $heroSub, depth: 26 }
  ];

  layers.forEach((layer) => {
    const moveX = gsap.quickTo(layer.$element, "x", { duration: 1.4, ease: "power3.out" });
    const moveY = gsap.quickTo(layer.$element, "y", { duration: 1.4, ease: "power3.out" });

    window.addEventListener("pointermove", (event) => {
      const offsetX = event.clientX / window.innerWidth - 0.5;
      const offsetY = event.clientY / window.innerHeight - 0.5;
      moveX(-offsetX * layer.depth);
      moveY(-offsetY * layer.depth);
    });
  });
};

export const startExtra = () => {
  if (!hasMouse || reduceMotion) {
    return;
  }
  makeCursorLight();
  makeMagnetic();
  makeHeroDepth();
};
