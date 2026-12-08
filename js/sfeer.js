const $root = document.documentElement;
const $sky = document.querySelector(".sky");
const ctx = $sky.getContext("2d");

const BOKEH_COUNT = 28;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const MOODS = {
  dream:    { base: "#ecdaee", a: "#f4bfd8", b: "#dcc3ee", c: "#e7b6d6", ink: "#2a1a33", grain: 0.07 },
  noise:    { base: "#e9e4e6", a: "#ddd4d8", b: "#efeaec", c: "#d8ced3", ink: "#1a1219", grain: 0.16 },
  night:    { base: "#1a0a24", a: "#4a1c4f", b: "#2a0f3a", c: "#6b2a5c", ink: "#f6eef3", grain: 0.12 },
  music:    { base: "#1c0b26", a: "#7c3060", b: "#2e1240", c: "#5a2470", ink: "#f6eef3", grain: 0.11 },
  books:    { base: "#1d0c33", a: "#4d2493", b: "#2c1250", c: "#944692", ink: "#f8f0f6", grain: 0.1 },
  memories: { base: "#3a1846", a: "#b95c85", b: "#753563", c: "#e2a6c6", ink: "#fff6fa", grain: 0.08 },
  drawing:  { base: "#ecd3e6", a: "#f6c6dc", b: "#dab8e8", c: "#c9a2dc", ink: "#2a1a33", grain: 0.06 },
  quiet:    { base: "#f3e3ef", a: "#f8d3e3", b: "#e6cdea", c: "#dcc6f2", ink: "#2a1a33", grain: 0.04 }
};

let lenis = null;
let getLimit = null;
let onBlocked = null;
const now = { ...MOODS.dream };
const pointer = { x: 0, y: 0 };
let scrollDrift = 0;

const bokeh = Array.from({ length: BOKEH_COUNT }, () => ({
  x: Math.random(),
  y: Math.random(),
  depth: 0.2 + Math.random() * 0.8,
  size: 0.004 + Math.random() * 0.018,
  alpha: 0.05 + Math.random() * 0.2,
  phase: Math.random() * Math.PI * 2
}));

const setupLenis = () => {
  if (!window.Lenis) {
    return;
  }
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on("scroll", ScrollTrigger.update);
  lenis.on("scroll", keepInLimit);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
};

export const setScrollLimit = (limitFunction, blockedFunction) => {
  getLimit = limitFunction;
  onBlocked = blockedFunction || null;
};

const keepInLimit = () => {
  if (getLimit === null) {
    return;
  }
  const limit = getLimit();
  const current = lenis ? lenis.scroll : window.scrollY;
  if (current > limit) {
    jumpTo(limit);
    if (onBlocked) {
      onBlocked();
    }
  }
};

export const jumpTo = (y) => {
  if (lenis) {
    lenis.scrollTo(y, { immediate: true, force: true });
  } else {
    window.scrollTo(0, y);
  }
};

export const setMood = (name) => {
  gsap.to(now, { ...MOODS[name], duration: 1.8, ease: "power2.inOut", overwrite: "auto" });
};

const resize = () => {
  const ratio = Math.min(window.devicePixelRatio, 1.5);
  $sky.width = window.innerWidth * ratio;
  $sky.height = window.innerHeight * ratio;
};

const toHex = (color) => {
  if (color[0] === "#") {
    return color.slice(0, 7);
  }
  const numbers = color.match(/[\d.]+/g).slice(0, 3);
  return "#" + numbers.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
};

const drawBlob = (x, y, radius, color) => {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, toHex(color));
  gradient.addColorStop(1, toHex(color) + "00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, $sky.width, $sky.height);
};

const followPointer = (event) => {
  gsap.to(pointer, {
    x: event.clientX / window.innerWidth - 0.5,
    y: event.clientY / window.innerHeight - 0.5,
    duration: 2.5,
    ease: "power2.out",
    overwrite: true
  });
};

const drawBokeh = (w, h, time) => {
  const velocity = lenis ? lenis.velocity : 0;
  scrollDrift += 0.0004 + velocity * 0.00006;

  bokeh.forEach((dot) => {
    const y = ((dot.y - scrollDrift * dot.depth) % 1 + 1) % 1;
    const x = dot.x + Math.sin(time * 0.2 + dot.phase) * 0.01 * dot.depth + pointer.x * 0.03 * dot.depth;
    const radius = Math.max(w, h) * dot.size * (0.6 + dot.depth);
    const glow = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius);

    glow.addColorStop(0, `rgba(255, 255, 255, ${dot.alpha})`);
    glow.addColorStop(0.4, `rgba(255, 240, 250, ${dot.alpha * 0.5})`);
    glow.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x * w - radius, y * h - radius, radius * 2, radius * 2);
  });
};

const drawSky = (time) => {
  const w = $sky.width;
  const h = $sky.height;
  const big = Math.max(w, h);
  const t = time * 0.12;

  ctx.fillStyle = toHex(now.base);
  ctx.fillRect(0, 0, w, h);

  drawBlob(w * (0.22 + Math.sin(t) * 0.08 + pointer.x * 0.08), h * (0.3 + Math.cos(t * 0.8) * 0.1 + pointer.y * 0.08), big * 0.55, now.a);
  drawBlob(w * (0.8 + Math.cos(t * 0.7) * 0.08 - pointer.x * 0.06), h * (0.72 + Math.sin(t * 0.9) * 0.08 - pointer.y * 0.06), big * 0.5, now.b);
  drawBlob(w * (0.6 + Math.sin(t * 0.5) * 0.12 + pointer.x * 0.04), h * (0.18 + Math.sin(t * 1.1) * 0.08 + pointer.y * 0.04), big * 0.4, now.c);

  if (!reduceMotion) {
    drawBokeh(w, h, time);
  }

  $root.style.setProperty("--ink", now.ink);
  $root.style.setProperty("--grain", now.grain);
};

export const splitWords = (element) => {
  const words = [];

  [...element.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (part.trim() === "") {
          element.insertBefore(document.createTextNode(part), node);
        } else {
          const span = document.createElement("span");
          span.className = "word";
          span.textContent = part;
          element.insertBefore(span, node);
          words.push(span);
        }
      });
      node.remove();
    } else {
      node.classList.add("word");
      words.push(node);
    }
  });

  return words;
};

export const maskWords = (element) => {
  return splitWords(element).map((word) => {
    const mask = document.createElement("span");
    mask.className = "word-mask";
    word.parentNode.insertBefore(mask, word);
    mask.appendChild(word);
    return word;
  });
};

const splitChars = (element) => {
  const chars = [];

  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();

        child.textContent.split(/(\s+)/).forEach((part) => {
          if (part === "") {
            return;
          }

          if (part.trim() === "") {
            const space = document.createElement("span");
            space.className = "char";
            space.textContent = " ";
            fragment.appendChild(space);
            chars.push(space);
            return;
          }
          const word = document.createElement("span");
          word.className = "type-word";
          [...part].forEach((letter) => {
            const char = document.createElement("span");
            char.className = "char";
            char.textContent = letter;
            word.appendChild(char);
            chars.push(char);
          });
          fragment.appendChild(word);
        });

        child.replaceWith(fragment);
      } else {
        walk(child);
      }
    });
  };

  walk(element);
  return chars;
};

export const typeInto = (timeline, element, position, speed = 0.03, ease = "none") => {
  const chars = splitChars(element);
  const $del = element.querySelector("del");
  const $fix = element.querySelector(".fix");
  const fixChars = $fix ? [...$fix.querySelectorAll(".char")] : [];
  const firstChars = chars.filter((char) => !fixChars.includes(char));

  timeline.set(element, { "--caret": 1 }, position);

  timeline.fromTo(firstChars,
    { display: "none" },
    { display: "inline", duration: 0.001, stagger: { each: speed, ease: ease }, ease: "none" },
    position === undefined ? undefined : ">"
  );

  if ($del) {
    timeline.to({}, { duration: 0.25 });
    timeline.fromTo($del, { backgroundSize: "0% 3px" }, { backgroundSize: "100% 3px", duration: 0.3, ease: "power2.out" });
    timeline.fromTo(fixChars,
      { display: "none" },
      { display: "inline", duration: 0.001, stagger: speed, ease: "none" },
      "+=0.15"
    );
  }

  return chars;
};

const setupMoods = () => {
  const $moodSections = document.querySelectorAll("[data-mood]");

  $moodSections.forEach(($moodSection, index) => {
    ScrollTrigger.create({
      trigger: $moodSection,
      start: "top 55%",
      onEnter: () => {
        setMood($moodSection.dataset.mood);
      },
      onLeaveBack: () => {
        if (index > 0) {
          setMood($moodSections[index - 1].dataset.mood);
        } else {
          setMood("night");
        }
      }
    });
  });
};

setupLenis();
window.addEventListener("scroll", keepInLimit);

export const startAtmosphere = () => {
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", followPointer);
  gsap.ticker.add(drawSky);
  setupMoods();
};
