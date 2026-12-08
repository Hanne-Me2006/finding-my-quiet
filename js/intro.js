import { splitWords, typeInto, setMood } from "./sfeer.js";

const $section = document.querySelector(".intro");
const $dusk = $section.querySelector(".intro-dusk");
const $orb = $section.querySelector(".intro-orb");
const $sparks = $section.querySelector(".intro-sparks");
const $heartbeat = $section.querySelector(".intro-heartbeat");
const $hero = $section.querySelector(".hero");
const $heroTitle = $section.querySelector(".hero-title");
const $heroSub = $section.querySelector(".hero-sub");
const $quietWord = $heroTitle.querySelector("em");
const $scrollCue = $section.querySelector(".scroll-cue");
const $driftWords = $section.querySelectorAll(".drift-word");
const $logs = $section.querySelectorAll(".log");
const $pulse = $section.querySelector(".pulse");
const $pulseDot = $section.querySelector(".pulse-dot");
const $pulseNumber = $section.querySelector(".pulse-number");
const $portal = $section.querySelector(".portal");
const $portalBg = $section.querySelector(".portal-bg");
const $stars = $section.querySelector(".portal-stars");
const $breatheBubbles = $section.querySelector(".breathe-bubbles");
const $pauseWord = $section.querySelector(".pause-word");
const $pauseSub = $section.querySelector(".pause-sub");
const $subIn = $section.querySelector(".sub-in");
const $subOut = $section.querySelector(".sub-out");

const STAR_COUNT = 70;
const SPARK_COUNT = 70;
const BUBBLE_COUNT = 16;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const blurAmount = reduceMotion ? 0 : 1;

const stress = { value: 0 };
const heart = { bpm: 72 };
let isVisible = true;
let drifters = [];
let orbBreath;
let beat;

const blur = (pixels) => `blur(${pixels * blurAmount}px)`;

const gatherSparks = () => {
  if (reduceMotion) {
    return;
  }

  const reach = Math.hypot(window.innerWidth, window.innerHeight) * 0.6;

  for (let i = 0; i < SPARK_COUNT; i++) {
    const $spark = document.createElement("span");
    $sparks.appendChild($spark);

    const angle = gsap.utils.random(0, Math.PI * 2);
    const distance = reach * gsap.utils.random(0.35, 1.1);
    const travel = gsap.utils.random(1.4, 2.2);
    const fly = gsap.timeline({ delay: gsap.utils.random(0, 1.2), onComplete: () => $spark.remove() });

    fly.fromTo($spark,
      { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, scale: gsap.utils.random(0.4, 1.4), opacity: 0 },
      { opacity: gsap.utils.random(0.6, 1), duration: 0.4, ease: "power1.out" }
    );

    fly.to($spark, { x: 0, y: 0, duration: travel, ease: "power3.inOut" }, 0.1);
    fly.to($spark, { scale: 0.2, opacity: 0, duration: 0.5, ease: "power2.in" }, travel - 0.3);
  }
};

const startMorning = () => {
  const heroWords = splitWords($heroTitle);

  gatherSparks();
  gsap.from($orb, { autoAlpha: 0, scale: 0.2, duration: 2.4, ease: "power2.out", delay: reduceMotion ? 0 : 1.2 });

  gsap.from(heroWords, { autoAlpha: 0, yPercent: 40, filter: blur(14), duration: 1.6, ease: "power3.out", stagger: 0.1, delay: 2.2 });
  gsap.from($scrollCue, { autoAlpha: 0, y: 12, duration: 1.4, delay: 3.2 });

  const heroTyping = gsap.timeline({ delay: 3.8 });
  typeInto(heroTyping, $heroSub, 0, 0.05);
};

const startHeart = () => {
  orbBreath = gsap.to($orb, { scale: 1.12, duration: 4, ease: "sine.inOut", repeat: -1, yoyo: true });

  beat = gsap.timeline({ repeat: -1 });
  beat.to($pulseDot, { scale: 1.8, duration: 0.12, ease: "power2.out" });
  beat.to($pulseDot, { scale: 1, duration: 0.35, ease: "power2.in" });
  beat.to({}, { duration: 0.36 });
};

const updateHeart = () => {
  $pulseNumber.textContent = Math.round(heart.bpm);
  beat.timeScale(heart.bpm / 72);
};

const placeDrifters = () => {
  const screenScale = Math.min(1, window.innerWidth / 1100) * 0.6 + 0.4;

  drifters = [...$driftWords].map(($word) => {
    const depth = gsap.utils.random(0.25, 1);
    const isSentence = $word.classList.contains("drift-sentence");

    let left = 0;
    let top = 0;
    do {
      left = gsap.utils.random(4, isSentence ? 70 : 86);
      top = gsap.utils.random(12, 86);
    } while (left > 18 && left < 74 && top > 28 && top < 72);

    gsap.set($word, {
      left: left + "%",
      top: top + "%",
      fontSize: (14 + depth * 34) * screenScale * (isSentence ? 0.7 : 1),
      zIndex: Math.round(depth * 10)
    });

    return {
      $word: $word,
      depth: depth,
      speed: gsap.utils.random(0.15, 0.4),
      phase: gsap.utils.random(0, Math.PI * 2),
      opacity: 0.25 + depth * 0.55,
      blur: (1 - depth) * 7
    };
  });
};

const draw = () => {
  if (!isVisible || reduceMotion) {
    return;
  }

  const time = gsap.ticker.time;
  const level = stress.value;
  const hurry = 1 + level * 4;
  const shake = Math.pow(level, 2) * 7;

  drifters.forEach((item) => {
    const t = time * item.speed * hurry + item.phase;
    gsap.set(item.$word, {
      x: Math.sin(t) * 26 * item.depth + gsap.utils.random(-1, 1) * shake * item.depth,
      y: Math.cos(t * 0.8) * 18 * item.depth + gsap.utils.random(-1, 1) * shake * item.depth
    });
  });

  const beatPhase = (gsap.getProperty($pulseDot, "scale") - 1) / 0.8;
  gsap.set($heartbeat, { opacity: Math.pow(level, 1.5) * (0.35 + 0.65 * beatPhase) });

  const lineShake = Math.pow(level, 3) * 3;
  gsap.set($logs, { marginLeft: gsap.utils.random(-1, 1) * lineShake });

  orbBreath.timeScale(1 + level * 3);
};

const makeBreatheBubbles = () => {
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    const $bubble = document.createElement("span");
    $breatheBubbles.appendChild($bubble);

    const size = gsap.utils.random(60, 260);
    gsap.set($bubble, {
      width: size,
      height: size,
      left: gsap.utils.random(0, 100) + "%",
      top: gsap.utils.random(0, 100) + "%",
      xPercent: -50,
      yPercent: -50,
      scale: 0.3,
      opacity: 0
    });

    if (!reduceMotion) {

      gsap.to($bubble, {
        scale: gsap.utils.random(0.9, 1.4),
        opacity: gsap.utils.random(0.4, 0.9),
        duration: gsap.utils.random(2.5, 5),
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        delay: gsap.utils.random(0, 4)
      });
    }
  }
};

const makeStars = () => {
  for (let i = 0; i < STAR_COUNT; i++) {
    const $star = document.createElement("span");
    $stars.appendChild($star);

    gsap.set($star, {
      left: gsap.utils.random(0, 100) + "%",
      top: gsap.utils.random(0, 100) + "%",
      scale: gsap.utils.random(0.4, 1.4),
      opacity: gsap.utils.random(0.2, 0.9)
    });

    if (!reduceMotion) {
      gsap.to($star, {
        opacity: gsap.utils.random(0.05, 0.4),
        duration: gsap.utils.random(1.5, 4),
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        delay: gsap.utils.random(0, 3)
      });
    }
  }
};

const setupScroll = () => {
  const intro = gsap.timeline({
    scrollTrigger: {
      trigger: $section,
      start: "top top",
      end: "+=14000",
      pin: true,
      scrub: 1,
      onToggle: (self) => {
        isVisible = self.isActive || self.progress === 0;
      }
    }
  });

  intro.to([$hero, $scrollCue], { autoAlpha: 0, yPercent: -20, filter: blur(12), duration: 2 }, 1);

  intro.to(stress, { value: 1, duration: 22, ease: "power1.in" }, 2);
  intro.to($dusk, { opacity: 0.9, duration: 16, ease: "power1.inOut" }, 2.5);
  intro.to($section, { color: "#f6f2fb", duration: 2 }, 5);
  intro.to($orb, { scale: 0.55, opacity: 0.3, duration: 14, ease: "power1.in" }, 2.5);
  intro.to(heart, { bpm: 150, duration: 20, ease: "power2.in", onUpdate: updateHeart }, 1.5);

  $logs.forEach(($line, index) => {
    const start = 3 + index * 4.6;
    const isLast = index === $logs.length - 1;

    intro.set($line, { autoAlpha: 1 }, start);

    if (isLast) {
      typeInto(intro, $line, start + 0.3, 0.09);
    } else {
      const words = splitWords($line);
      intro.from(words, { autoAlpha: 0, yPercent: 35, filter: blur(12), duration: 1.2, stagger: 0.3, ease: "power2.out" }, start + 0.2);

      intro.to($line, { autoAlpha: 0, y: -30, filter: blur(10), duration: 0.6, ease: "power2.in" }, start + 4);
    }
  });

  drifters.forEach((item, index) => {
    const start = 3.4 + Math.sqrt(index / drifters.length) * 20;
    intro.fromTo(item.$word,
      { autoAlpha: 0, scale: 0.7, filter: blur(item.blur + 16) },
      { autoAlpha: item.opacity, scale: 1, filter: blur(item.blur), duration: 1.4, ease: "power2.out" },
      start
    );
  });

  intro.to($logs[$logs.length - 1], { autoAlpha: 0, filter: blur(14), scale: 1.08, duration: 0.8 }, 26.6);
  intro.to($driftWords, {
    autoAlpha: 0,
    scale: 1.6,
    filter: blur(24),
    duration: 1.4,
    ease: "power2.in",
    stagger: { each: 0.02, from: "center" }
  }, 26.4);
  intro.to($heartbeat, { opacity: 0, duration: 1.5 }, "<");
  intro.to(stress, { value: 0, duration: 2, ease: "power2.out" }, 26.8);
  intro.to($orb, { scale: 7, opacity: 1, duration: 2, ease: "power2.inOut" }, 26.8);
  intro.to($dusk, { opacity: 0, duration: 1.6 }, 27.2);
  intro.to(heart, { bpm: 64, duration: 2.5, ease: "power2.out", onUpdate: updateHeart }, 27);

  intro.to({}, {
    duration: 0.01,
    onStart: () => setMood("night"),
    onReverseComplete: () => setMood("dream")
  }, 28.2);
  intro.to($portal, { "--open": 100, duration: 2.4, ease: "power2.inOut" }, 28.2);
  intro.to($orb, { opacity: 0, duration: 1 }, 29.6);
  intro.to($section, { color: "#f3f1ee", duration: 1 }, 28.2);
  intro.fromTo($breatheBubbles, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2 }, 28.4);

  intro.set($pauseWord, { autoAlpha: 1 }, 29);
  intro.fromTo($pauseWord,
    { autoAlpha: 0, scale: 1.2, filter: blur(20) },
    { autoAlpha: 1, scale: 1, filter: blur(0), duration: 1.4, ease: "power3.out" },
    29
  );

  intro.fromTo($subIn, { autoAlpha: 0, y: 10, filter: blur(8) }, { autoAlpha: 1, y: 0, filter: blur(0), duration: 1.2, ease: "power2.out" }, 30.4);
  intro.to($pauseWord, { scale: 1.08, duration: 2.2, ease: "sine.inOut" }, 30.4);

  intro.fromTo($subOut, { autoAlpha: 0, y: 10, filter: blur(8) }, { autoAlpha: 1, y: 0, filter: blur(0), duration: 1.2, ease: "power2.out" }, 32.6);
  intro.to($pauseWord, { scale: 1, duration: 2.2, ease: "sine.inOut" }, 32.6);
  intro.to([$pauseWord, $pauseSub, $pulse], { autoAlpha: 0, filter: blur(10), duration: 1 }, 35.4);
  intro.to($breatheBubbles, { autoAlpha: 0, duration: 1.2 }, 35.4);

  intro.to($portalBg, { opacity: 0, duration: 1.5 }, 35.8);
  intro.to({}, { duration: 0.5 }, 37.3);
};

const restlessQuiet = () => {
  if (reduceMotion) {
    return;
  }

  let frame = 0;

  const tremble = () => {
    if (!isVisible) {
      return;
    }
    frame++;
    if (frame % 3 !== 0) {
      return;
    }

    gsap.set($quietWord, {
      x: gsap.utils.random(-1.2, 1.2),
      y: gsap.utils.random(-1, 1),
      rotation: gsap.utils.random(-0.8, 0.8)
    });

    if (Math.random() < 0.025) {
      gsap.fromTo($quietWord,
        { opacity: 0.5, filter: "blur(1.5px)" },
        { opacity: 1, filter: "blur(0px)", duration: 0.4, overwrite: "auto" }
      );
    }
  };

  gsap.delayedCall(4.6, () => gsap.ticker.add(tremble));
};

const followMouse = () => {
  if (reduceMotion) {
    return;
  }

  const moveX = gsap.quickTo($orb, "x", { duration: 1.8, ease: "power3.out" });
  const moveY = gsap.quickTo($orb, "y", { duration: 1.8, ease: "power3.out" });

  window.addEventListener("pointermove", (event) => {
    moveX((event.clientX / window.innerWidth - 0.5) * window.innerWidth * 0.18);
    moveY((event.clientY / window.innerHeight - 0.5) * window.innerHeight * 0.18);
  });
};

export const startIntro = () => {
  placeDrifters();
  makeStars();
  makeBreatheBubbles();
  startHeart();
  startMorning();
  setupScroll();
  restlessQuiet();
  followMouse();
  gsap.ticker.add(draw);
};
