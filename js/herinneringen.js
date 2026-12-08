import { maskWords, setScrollLimit } from "./sfeer.js";

const $section = document.querySelector(".memories");
const $photos = [...$section.querySelectorAll(".photo")];
const $focusLayer = $section.querySelector(".memory-focus");
const $focusText = $section.querySelector(".focus-text");
const $hint = $section.querySelector(".memory-hint");
const $head = $section.querySelector(".memories-head");
const $line = $section.querySelector(".memory-line");
const $linePath = $line.querySelector("path");
const $albumTitle = $section.querySelector(".album-title");

const NEEDED = 3;
const SAG = 26;

const TABLE_X = [-430, -170, 90, 350, -300, 220];
const TABLE_Y = [-45, 10, -60, 0, 25, 35];

const HINTS = ["Open three memories to keep going.", "Two more.", "One more.", "Small moments. They're the ones that keep me going."];

let isAlbum = false;
let $openPhoto = null;
let openedAt = 0;
const hung = [];
const draggables = new Map();
const swings = new Map();
let nudge;

const throwPhotos = () => {
  const landing = gsap.timeline({
    scrollTrigger: { trigger: $section, start: "top 60%" }
  });

  gsap.set($line, { autoAlpha: 1 });

  landing.fromTo($line,
    { clipPath: "inset(-50% 100% -50% 0%)" },
    { clipPath: "inset(-50% 0% -50% 0%)", duration: 1.8, ease: "power2.inOut" },
    0
  );

  landing.fromTo($photos,
    {
      autoAlpha: 0,
      scale: 2.2,
      y: 500,
      rotation: () => gsap.utils.random(-120, 120)
    },
    {
      autoAlpha: 1,
      scale: 1,
      x: (index) => TABLE_X[index] + gsap.utils.random(-40, 40),
      y: (index) => TABLE_Y[index] + gsap.utils.random(-20, 20),
      rotation: () => gsap.utils.random(-14, 14),
      duration: 1.2,
      ease: "power3.out",
      stagger: 0.18
    },
    0.2
  );

  landing.fromTo($photos.map(($photo) => $photo.querySelector(".front-img")),
    { filter: "brightness(2.6) saturate(0) blur(6px)" },
    { filter: "brightness(1) saturate(0.9) blur(0px)", duration: 3, ease: "sine.out", stagger: 0.18 },
    0.8
  );
  landing.from($hint, { autoAlpha: 0, y: 16, duration: 0.8, ease: "power2.out" }, 1.4);
};

const getLineY = (t) => {
  const box = $line.getBoundingClientRect();
  const sectionBox = $section.getBoundingClientRect();
  const curve = 40 * (1 - t) * (1 - t) + 2 * 260 * t * (1 - t) + 40 * t * t;
  return box.top - sectionBox.top + (curve / 200) * box.height;
};

const placeOnLine = ($photo, slot) => {
  $photo.classList.add("is-hung");
  const t = 0.5 + (slot - ($photos.length - 1) / 2) * 0.145;
  $photo.style.left = t * $section.offsetWidth - $photo.offsetWidth / 2 + "px";
  $photo.style.top = getLineY(t) + 2 + "px";
  $photo.dataset.t = t;
  gsap.set($photo, { x: 0, y: 0, rotation: 0, scale: 1, zIndex: 1, transformOrigin: "50% 0%" });
};

const swing = ($photo) => {
  if (swings.has($photo)) {
    swings.get($photo).kill();
  }
  swings.set($photo, gsap.to($photo, {
    rotation: gsap.utils.random(-4, 4),
    duration: gsap.utils.random(2.4, 3.6),
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1
  }));
};

const bounceLine = ($photo) => {
  const sag = { amount: 1 };
  const boxHeight = $line.getBoundingClientRect().height;
  gsap.fromTo(sag, { amount: 1 }, {
    amount: 0,
    duration: 1.8,
    ease: "elastic.out(1, 0.35)",
    onUpdate: () => {
      $linePath.setAttribute("d", `M-20 40 Q500 ${260 + SAG * sag.amount} 1020 40`);

      hung.forEach(($other) => {
        const t = Number($other.dataset.t);
        gsap.set($other, { y: 2 * t * (1 - t) * SAG * sag.amount / 200 * boxHeight });
      });
    }
  });

  gsap.fromTo($photo, { rotation: gsap.utils.random([-9, 9]) }, {
    rotation: 0,
    duration: 1.8,
    ease: "elastic.out(1, 0.3)",
    onComplete: () => swing($photo)
  });
};

const stopSwing = () => {
  swings.forEach((tween) => tween.kill());
  swings.clear();
};

const rehang = () => {
  hung.forEach(($photo, slot) => placeOnLine($photo, slot));
};

const updateHint = () => {
  const text = HINTS[Math.min(hung.length, NEEDED)];
  if ($hint.textContent === text) {
    return;
  }
  gsap.to($hint, {
    autoAlpha: 0,
    y: -10,
    duration: 0.3,
    onComplete: () => {
      $hint.textContent = text;
      gsap.fromTo($hint, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" });
    }
  });
};

const makeNudge = () => {
  nudge = gsap.timeline({ paused: true });
  nudge.to($hint, { scale: 1.08, duration: 0.15, ease: "power2.out" });
  nudge.to($hint, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" });
};

const lockScroll = () => {
  if (isAlbum) {
    return;
  }
  setScrollLimit(
    () => $section.getBoundingClientRect().top + window.scrollY,
    () => {
      if (!nudge.isActive()) {
        nudge.restart();
      }
    }
  );
};

const finish = () => {
  const rest = $photos.filter(($photo) => !hung.includes($photo));
  gsap.set(rest, { autoAlpha: 1 });

  const firstSlot = hung.length;
  rest.forEach(($photo, index) => {
    draggables.get($photo).disable();
    const before = $photo.getBoundingClientRect();
    const rotation = gsap.getProperty($photo, "rotation");
    const startWidth = $photo.offsetWidth * gsap.getProperty($photo, "scale");

    placeOnLine($photo, firstSlot + index);
    $photo.classList.add("is-flying");
    const after = $photo.getBoundingClientRect();

    gsap.set($photo, {
      x: before.left + before.width / 2 - (after.left + after.width / 2),
      y: before.top + before.height / 2 - (after.top + after.height / 2),
      scale: startWidth / $photo.offsetWidth,
      rotation: rotation,
      transformOrigin: "50% 50%",
      zIndex: 5
    });

    const hang = gsap.timeline({ delay: 0.3 + index * 0.45 });

    hang.to($photo, { y: "-=26", scale: "*=1.05", duration: 0.35, ease: "power2.out" });

    hang.to($photo, { x: 0, y: -44, scale: 1, rotation: gsap.utils.random([-5, 5]), duration: 1, ease: "power3.inOut" });

    hang.to($photo, { y: 0, rotation: 0, duration: 0.35, ease: "power2.in" });
    hang.add(() => {
      $photo.classList.remove("is-flying");
      gsap.set($photo, { zIndex: 1, transformOrigin: "50% 0%" });
      hung.push($photo);
      bounceLine($photo);
    });
  });

  gsap.to($head, { autoAlpha: 0, duration: 0.5 });
  gsap.set($albumTitle, { autoAlpha: 1 });
  gsap.from(maskWords($albumTitle), { yPercent: 115, duration: 1, stagger: 0.06, ease: "power3.out", delay: 0.8 });
};

const openFocus = ($photo) => {
  stopSwing();
  $openPhoto = $photo;
  openedAt = Date.now();
  draggables.forEach((drag) => drag.disable());

  const state = Flip.getState($photo);
  $photo.classList.add("is-focus");
  gsap.set($photo, { x: 0, y: 0, rotation: 0, scale: 1 });
  Flip.from(state, { duration: 1, ease: "power3.inOut" });

  gsap.to($focusLayer, { autoAlpha: 1, duration: 0.6 });
  gsap.to($photos.filter(($other) => $other !== $photo), { autoAlpha: 0.15, duration: 0.6 });

  $focusText.textContent = $photo.dataset.story;
  const words = maskWords($focusText);
  gsap.set($focusText, { autoAlpha: 1 });
  gsap.from(words, { yPercent: 115, duration: 0.9, stagger: 0.025, ease: "power3.out", delay: 0.6 });
};

const closeFocus = () => {
  const $photo = $openPhoto;
  if ($photo === null) {
    return;
  }

  const state = Flip.getState($photo);
  $photo.classList.remove("is-focus");

  if (hung.includes($photo)) {
    placeOnLine($photo, hung.indexOf($photo));
  } else {
    hung.push($photo);
    draggables.get($photo).disable();
    placeOnLine($photo, hung.length - 1);
  }

  Flip.from(state, {
    duration: 1.1,
    ease: "power3.inOut",
    onComplete: () => {
      hung.filter(($other) => $other !== $photo).forEach(swing);
      bounceLine($photo);
    }
  });

  gsap.to($focusLayer, { autoAlpha: 0, duration: 0.5 });
  gsap.to($focusText, { autoAlpha: 0, duration: 0.3 });
  gsap.to($photos, { autoAlpha: 1, duration: 0.6, delay: 0.3 });

  $photos.forEach(($other) => {
    if (!hung.includes($other)) {
      draggables.get($other).enable();
    }
  });
  $openPhoto = null;

  updateHint();
  if (hung.length >= NEEDED && !isAlbum) {
    isAlbum = true;
    setScrollLimit(null);
    gsap.delayedCall(1, finish);
  }
};

const setupPhoto = ($photo) => {
  $photo.addEventListener("mouseenter", () => {
    if ($openPhoto !== null) {
      return;
    }
    if (hung.includes($photo)) {

      if (swings.has($photo)) {
        swings.get($photo).kill();
        swings.delete($photo);
      }
      gsap.fromTo($photo, { rotation: gsap.utils.random(-12, 12) }, {
        rotation: 0,
        duration: 1.6,
        ease: "elastic.out(1, 0.3)",
        overwrite: "auto",
        onComplete: () => {
          if ($openPhoto === null && hung.includes($photo)) {
            swing($photo);
          }
        }
      });
      return;
    }
    gsap.to($photo, { scale: 1.06, zIndex: 10, duration: 0.3 });
  });

  $photo.addEventListener("mouseleave", () => {
    if ($openPhoto !== null || hung.includes($photo)) {
      return;
    }
    gsap.to($photo, { scale: 1, zIndex: 1, duration: 0.3 });
  });

  $photo.addEventListener("click", () => {
    if ($openPhoto === $photo && Date.now() - openedAt > 400) {
      closeFocus();
    } else if (hung.includes($photo) && $openPhoto === null) {
      openFocus($photo);
    }
  });

  let baseRotation = 0;
  let lastX = 0;
  const tilt = gsap.quickTo($photo, "rotation", { duration: 0.4, ease: "power3.out" });

  const drag = Draggable.create($photo, {
    type: "x,y",
    bounds: $section,
    onPress: function () {
      gsap.set($photo, { zIndex: 30 });
      baseRotation = gsap.getProperty($photo, "rotation");
      lastX = this.x;
    },

    onDrag: function () {
      const speed = this.x - lastX;
      lastX = this.x;
      tilt(baseRotation + gsap.utils.clamp(-22, 22, speed * 1.6));
    },
    onRelease: () => {
      gsap.to($photo, { rotation: baseRotation, duration: 1, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
    },
    onClick: () => {
      if ($openPhoto === null) {
        openFocus($photo);
      }
    }
  })[0];

  draggables.set($photo, drag);
};

export const startMemories = () => {
  makeNudge();
  throwPhotos();
  $photos.forEach(setupPhoto);
  window.addEventListener("resize", rehang);
  $focusLayer.addEventListener("click", closeFocus);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeFocus();
    }
  });

  ScrollTrigger.create({
    trigger: $section,
    start: "top bottom",
    onEnter: lockScroll
  });
};
