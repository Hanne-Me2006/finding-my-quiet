import { splitWords } from "./sfeer.js";

const $section = document.querySelector(".feather-story");
const $wrap = $section.querySelector(".feather-wrap");
const $vane = $section.querySelector(".feather-vane");
const $barbs = $section.querySelector(".feather-barbs");
const $shaft = $section.querySelector(".feather-shaft");
const $lines = $section.querySelectorAll(".feather-line");
const $finalLine = $section.querySelector(".feather-final");
const $ripple = $section.querySelector(".feather-ripple");
const $light = $section.querySelector(".feather-light");
const $dust = $section.querySelector(".feather-dust");
const $title = $section.querySelector(".feather-title");

const SVG_NS = "http://www.w3.org/2000/svg";
const BARBS_PER_SIDE = 64;
const SWINGS = 2.5;
const LAND_AT = 0.8;
const DUST_COUNT = 22;
const LINE_GAP = 4.8;
const LINE_HOLD = 4.2;
const WORD_GAP = 0.3;
const FALL_START = 4;
const LINES_START = 8;

const wordCount = ($line) => $line.textContent.trim().split(/\s+/).length;
const lineHold = ($line) => Math.max(LINE_HOLD, wordCount($line) * WORD_GAP + 3.4);

const lineStarts = [];
let lineTime = LINES_START;
$lines.forEach(($line) => {
  lineStarts.push(lineTime);
  lineTime += lineHold($line) + 0.6;
});
const FALL = Math.max(28, lineTime - 4);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let smoothFall = 0;
const fall = { progress: 0 };
let isVisible = false;

const smoothstep = (from, to, value) => {
  const t = gsap.utils.clamp(0, 1, (value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const shaftPoint = (t) => {
  return { x: 60 + 9 * t * t - 3 * t, y: 350 - 340 * t };
};

const vaneWidth = (t, side) => {
  if (t < 0.16) {
    return 0;
  }
  const k = (t - 0.16) / 0.84;
  const shape = Math.pow(Math.sin(Math.PI * Math.pow(k, 0.8)), 0.6);
  return shape * (side < 0 ? 36 : 27);
};

const gaps = [
  { side: -1, from: 0.42, to: 0.46 },
  { side: 1, from: 0.63, to: 0.66 },
  { side: -1, from: 0.74, to: 0.76 }
];

const isInGap = (t, side) => {
  return gaps.some((gap) => gap.side === side && t > gap.from && t < gap.to);
};

const barbLength = (t, side) => {
  const ragged = 1 + 0.07 * Math.sin(t * 173 + side * 11) + 0.04 * Math.sin(t * 61);
  const gapCut = isInGap(t, side) ? 0.45 : 1;
  return vaneWidth(t, side) * ragged * gapCut;
};

const barbEnd = (t, side) => {
  const point = shaftPoint(t);
  const length = barbLength(t, side);
  return { x: point.x + side * length, y: point.y - length * 0.6 };
};

const addPath = (d, className) => {
  const $path = document.createElementNS(SVG_NS, "path");
  $path.setAttribute("d", d);
  if (className) {
    $path.classList.add(className);
  }
  $barbs.appendChild($path);
};

const drawFeather = () => {

  let shaftPath = "";
  for (let i = 0; i <= 40; i++) {
    const point = shaftPoint(i / 40);
    shaftPath += (i === 0 ? "M" : "L") + point.x.toFixed(1) + " " + point.y.toFixed(1);
  }
  $shaft.setAttribute("d", shaftPath);

  const steps = 120;
  let vanePath = "";
  for (let i = 0; i <= steps; i++) {
    const end = barbEnd(0.16 + (i / steps) * 0.84, -1);
    vanePath += (i === 0 ? "M" : "L") + end.x.toFixed(1) + " " + end.y.toFixed(1);
  }
  for (let i = steps; i >= 0; i--) {
    const end = barbEnd(0.16 + (i / steps) * 0.84, 1);
    vanePath += "L" + end.x.toFixed(1) + " " + end.y.toFixed(1);
  }
  $vane.setAttribute("d", vanePath + "Z");

  [-1, 1].forEach((side) => {
    for (let i = 0; i < BARBS_PER_SIDE; i++) {
      const t = 0.17 + (i / BARBS_PER_SIDE) * 0.81;

      const start = shaftPoint(t);
      const end = barbEnd(t, side);
      const width = barbLength(t, side);
      const controlX = start.x + side * width * 0.55;
      const controlY = start.y - width * 0.05;

      addPath(`M${start.x.toFixed(1)} ${start.y.toFixed(1)}Q${controlX.toFixed(1)} ${controlY.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
    }
  });

  for (let i = 0; i < 14; i++) {
    const t = 0.1 + random() * 0.1;
    const side = i % 2 === 0 ? -1 : 1;
    const start = shaftPoint(t);
    const length = 10 + random() * 14;
    const endX = start.x + side * length;
    const endY = start.y - length * (0.2 + random() * 0.6);
    const controlX = start.x + side * length * 0.3;
    const controlY = start.y + 6 * random();

    addPath(`M${start.x.toFixed(1)} ${start.y.toFixed(1)}Q${controlX.toFixed(1)} ${controlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`);
  }
};

const makeDust = () => {
  for (let i = 0; i < DUST_COUNT; i++) {
    const $speck = document.createElement("span");
    $dust.appendChild($speck);

    gsap.set($speck, {
      left: gsap.utils.random(5, 95) + "%",
      top: gsap.utils.random(10, 95) + "%",
      scale: gsap.utils.random(0.4, 1.2),
      opacity: gsap.utils.random(0.15, 0.6)
    });

    if (!reduceMotion) {
      gsap.to($speck, {
        y: gsap.utils.random(-90, -30),
        x: gsap.utils.random(-25, 25),
        opacity: gsap.utils.random(0.05, 0.4),
        duration: gsap.utils.random(6, 12),
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        delay: gsap.utils.random(0, 4)
      });
    }
  }
};

const getLandY = () => window.innerHeight * LAND_AT;

const placeFeather = () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const featherHeight = $wrap.offsetHeight;

  smoothFall += (fall.progress - smoothFall) * 0.05;
  const p = smoothFall;
  const time = gsap.ticker.time;

  const landing = smoothstep(0.86, 1, p);

  const startY = height * 0.3;
  const endY = getLandY() - featherHeight / 2;
  const y = startY + (endY - startY) * (1 - Math.pow(1 - p, 1.4));

  const angle = p * Math.PI * 2 * SWINGS;
  const reach = Math.min(width * 0.22, 320) * (reduceMotion ? 0.25 : 1);
  const x = Math.sin(angle) * reach * (1 - 0.75 * p);

  const tilt = 12 + Math.cos(angle) * 34 * (1 - 0.5 * p);
  const rotation = gsap.utils.interpolate(tilt, 74, landing);

  const rotationY = reduceMotion ? 0 : Math.sin(angle) * 50 * (1 - landing);

  const alive = reduceMotion ? 0 : 1 - landing;
  const flutter = (Math.sin(time * 1.9) * 2.5 + Math.sin(time * 3.3) * 1.2) * alive;
  const bob = Math.sin(time * 1.3) * 5 * alive;

  gsap.set($wrap, {
    x: x,
    y: y + bob,
    rotation: rotation + flutter,
    rotationY: rotationY,
    transformPerspective: 700
  });
};

const placeRipple = () => {
  gsap.set($ripple, { y: getLandY() + $wrap.offsetHeight * 0.12 });
};

const update = () => {
  if (isVisible) {
    placeFeather();
  }
};

const setupTimeline = () => {
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: $section,
      start: "top top",
      end: "+=15500",
      invalidateOnRefresh: true,
      pin: true,
      scrub: 1,
      onToggle: (self) => {
        isVisible = self.isActive;
        placeFeather();
      },
      onRefresh: placeRipple
    }
  });

  const titleWords = splitWords($title);
  gsap.set($title, { autoAlpha: 1, yPercent: -50 });
  const titleIn = gsap.timeline({ paused: true });
  titleIn.from(titleWords, {
    autoAlpha: 0,
    y: 40,
    filter: "blur(14px)",
    duration: 2.4,
    stagger: 0.25,
    ease: "power3.out",
    force3D: true
  });
  titleIn.from($title, { scale: 1.05, duration: 3.2, ease: "power2.out", force3D: true }, 0);

  ScrollTrigger.create({
    trigger: $section,
    start: "top 55%",
    onEnter: () => titleIn.play(),
    onLeaveBack: () => titleIn.reverse()
  });

  timeline.to($title, {
    y: () => -window.innerHeight * 0.26,
    scale: 0.6,
    duration: 1.6,
    ease: "power3.inOut"
  }, 2);

  const featherIn = gsap.fromTo($wrap,
    { autoAlpha: 0, filter: "blur(10px)", scale: 0.85 },
    { autoAlpha: 1, filter: "blur(0px)", scale: 1, duration: 2.4, ease: "sine.out", paused: true }
  );
  timeline.call(() => {
    if (timeline.scrollTrigger.direction > 0) {
      featherIn.play();
    } else {
      featherIn.reverse();
    }
  }, null, 3.4);

  timeline.to($title, { autoAlpha: 0, y: "-=50", duration: 1.4, ease: "power2.in" }, 6.6);

  timeline.to(fall, { progress: 1, duration: FALL, ease: "none" }, FALL_START);

  timeline.fromTo($light, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1.1, duration: FALL, ease: "power1.in" }, FALL_START);

  const blur = reduceMotion ? "blur(0px)" : "blur(12px)";

  $lines.forEach(($line, index) => {
    const start = lineStarts[index];
    const words = splitWords($line);

    timeline.set($line, { autoAlpha: 1 }, start);
    timeline.from(words, {
      autoAlpha: 0,
      yPercent: 35,
      filter: blur,
      duration: 1.1,
      stagger: WORD_GAP,
      ease: "power2.out"
    }, start);

    timeline.to($line, {
      autoAlpha: 0,
      y: -24,
      filter: blur,
      duration: 0.45,
      ease: "power2.in"
    }, start + lineHold($line));
  });

  const LAND = FALL_START + FALL;

  timeline.fromTo($ripple,
    { autoAlpha: 0, scale: 0.3 },
    { autoAlpha: 1, scale: 1, duration: 0.5, ease: "power2.out" },
    LAND - 0.6
  );
  timeline.to($ripple, { autoAlpha: 0, scale: 1.8, duration: 0.8, ease: "power2.out" }, LAND - 0.1);

  timeline.set($finalLine, { autoAlpha: 1 }, LAND - 0.5);
  timeline.from(splitWords($finalLine), {
    autoAlpha: 0,
    yPercent: 35,
    filter: blur,
    duration: 1.1,
    stagger: WORD_GAP,
    ease: "power2.out"
  }, LAND - 0.5);

  timeline.to({}, { duration: 3 });
};

export const startFeather = () => {
  drawFeather();
  makeDust();
  setupTimeline();
  placeFeather();
  placeRipple();
  gsap.ticker.add(update);
};
