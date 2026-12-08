import { buildSpread } from "./teksten.js";
import { buildObject } from "./kader.js";
import { startIntro } from "./intro.js";
import { startExtra } from "./extra.js";
import { startFeather } from "./veertje.js";
import { startHeadphones } from "./koptelefoon.js";
import { startBook } from "./boek.js";
import { startMemories } from "./herinneringen.js";
import { startDrawing } from "./tekenen.js";
import { startEnd } from "./einde.js";
import { showPopup } from "./popup.js";
import { startAtmosphere, maskWords } from "./sfeer.js";

const $chapters = document.querySelectorAll(".chapter");

const MODE = new URLSearchParams(location.search).get("mode") === "frames" ? "frames" : "mp4";
const VIDEO_ERROR = "This video couldn't load. You can keep scrolling.";

const drawCover = ($canvas, img) => {
  const ctx = $canvas.getContext("2d");
  const scale = Math.max($canvas.width / img.naturalWidth, $canvas.height / img.naturalHeight);
  const width = img.naturalWidth * scale;
  const height = img.naturalHeight * scale;
  ctx.drawImage(img, ($canvas.width - width) / 2, ($canvas.height - height) / 2, width, height);
};

const setupVideo = ($video) => {
  $video.pause();
  $video.addEventListener("error", () => showPopup(VIDEO_ERROR));

  $video.addEventListener("loadedmetadata", () => {
    $video.currentTime = 0.001;
  });

  let lastTime = -1;

  return (progress) => {
    if (!$video.duration) {
      return;
    }
    const time = progress * ($video.duration - 0.05);

    if (Math.abs(time - lastTime) < 0.01) {
      return;
    }
    lastTime = time;
    $video.currentTime = time;
  };
};

const setupFrames = ($chapter, $video, $canvas) => {

  $video.removeAttribute("src");
  $video.load();

  const folder = $chapter.dataset.frames;
  const count = Number($chapter.dataset.count);
  const frames = [];
  let current = 0;
  let failed = false;

  const draw = () => {
    for (let i = current; i >= 0; i--) {
      const img = frames[i];
      if (img && img.complete && img.naturalWidth) {
        drawCover($canvas, img);
        return;
      }
    }
  };

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio, 2);
    $canvas.width = $canvas.clientWidth * ratio;
    $canvas.height = $canvas.clientHeight * ratio;
    draw();
  };

  const load = () => {
    for (let i = 0; i < count; i++) {
      const img = new Image();
      img.src = `${folder}${String(i + 1).padStart(4, "0")}.webp`;
      img.addEventListener("load", () => {
        if (i === current) {
          draw();
        }
      });
      img.addEventListener("error", () => {
        if (failed) {
          return;
        }
        failed = true;
        showPopup(VIDEO_ERROR);
      });
      frames.push(img);
    }
  };

  ScrollTrigger.create({ trigger: $chapter, start: "top bottom+=1500", once: true, onEnter: load });
  window.addEventListener("resize", resize);
  resize();

  return (progress) => {
    current = Math.round(progress * (count - 1));
    draw();
  };
};

const setupNotes = ($chapter) => {
  const notes = [...$chapter.querySelectorAll(".note")].map(($note) => ({
    $note: $note,
    at: Number($note.dataset.at),
    words: maskWords($note),
    $strike: $note.querySelector("del")
  }));
  let activeNote = -1;

  const showNote = (note) => {
    gsap.killTweensOf([note.$note, note.words, note.$strike].filter(Boolean));
    gsap.set(note.$note, { autoAlpha: 1, y: 0 });
    gsap.fromTo(note.words, { yPercent: 115 }, { yPercent: 0, duration: 1.1, stagger: 0.05, ease: "power3.out", delay: 0.35 });
    if (note.$strike) {
      gsap.fromTo(note.$strike, { backgroundSize: "0% 3px" }, { backgroundSize: "100% 3px", duration: 0.5, ease: "power2.inOut", delay: 1.4 });
    }
  };

  const hideNote = (note) => {
    gsap.killTweensOf(note.$note);
    gsap.to(note.$note, { autoAlpha: 0, y: -24, duration: 0.4, ease: "power2.in" });
  };

  return (progress) => {
    let index = -1;
    notes.forEach((note, i) => {
      if (progress >= note.at) {
        index = i;
      }
    });
    if (index === activeNote) {
      return;
    }
    if (activeNote >= 0) {
      hideNote(notes[activeNote]);
    }
    if (index >= 0) {
      showNote(notes[index]);
    }
    activeNote = index;
  };
};

const setupEqualizer = ($equalizer, $title, timeline) => {
  const BARS = 48;
  const bars = [];
  for (let i = 0; i < BARS; i++) {
    const $bar = document.createElement("span");
    $equalizer.appendChild($bar);
    bars.push({ $bar: $bar, seed: Math.random() * 10 });
  }

  const volume = { level: 1 };
  timeline.fromTo(volume, { level: 1 }, { level: 0.04, duration: 4, ease: "power2.inOut" }, "text");
  timeline.from($equalizer, { autoAlpha: 0, duration: 0.6 }, "text");

  gsap.ticker.add(() => {
    if (!timeline.scrollTrigger || !timeline.scrollTrigger.isActive) {
      return;
    }
    const time = gsap.ticker.time;
    bars.forEach((item, index) => {
      const wild = Math.abs(Math.sin(time * 6 + item.seed) * Math.cos(time * 3.3 + index));
      const calm = 0.06 + Math.sin(time * 1.2 + index * 0.35) * 0.04;
      const height = calm + wild * volume.level;
      gsap.set(item.$bar, { scaleY: Math.min(1, height) });
    });
  });

  const $downWord = $title.querySelector("em");
  if ($downWord) {
    timeline.to($downWord.parentElement, { y: 22, duration: 1.2, ease: "bounce.out" }, "text+=1.1");
  }
};

const setupExplain = ($text, $explain, timeline) => {
  const $intro = $text.querySelector(".chapter-intro");
  const explainWords = maskWords($explain.querySelector(".explain-big"));
  const $explainText = $explain.querySelectorAll(".explain-text");
  const isWide = () => window.innerWidth > 700;

  timeline.addLabel("explain", "text+=2.6");

  timeline.to($intro, {
    x: () => (isWide() ? -window.innerWidth * 0.2 : 0),
    y: () => (isWide() ? 0 : -window.innerHeight * 0.2),
    scale: () => (isWide() ? 0.78 : 0.7),
    duration: 1.6,
    ease: "power3.inOut"
  }, "explain");
  timeline.set($explain, { autoAlpha: 1 }, "explain+=0.6");
  timeline.from(explainWords, { yPercent: 115, duration: 1, stagger: 0.06, ease: "power3.out" }, "explain+=0.7");
  timeline.from($explainText, { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.5, ease: "power2.out" }, "explain+=1.3");
  timeline.to({}, { duration: 1.6 });
};

const setupChapter = ($chapter, index) => {
  const $video = $chapter.querySelector(".chapter-video");
  const $canvas = $chapter.querySelector(".chapter-canvas");
  const $dream = $chapter.querySelectorAll(".chapter-dream");
  const $notesBox = $chapter.querySelector(".chapter-notes");
  const $text = $chapter.querySelector(".chapter-text");
  const $title = $text.querySelector("h2");
  const $body = $text.querySelector(".chapter-intro p");
  const $equalizer = $text.querySelector(".equalizer");
  const $explain = $text.querySelector(".chapter-explain");
  const $object = $chapter.querySelector(".chapter-object");
  const $besideSpread = $text.querySelector(".chapter-spread[data-beside]");
  const $spread = $text.querySelector(".chapter-spread:not([data-beside])");

  const $media = MODE === "mp4" ? $video : $canvas;
  const dreamFilter = getComputedStyle($media).getPropertyValue("--dream-filter").trim();
  const render = MODE === "mp4" ? setupVideo($video) : setupFrames($chapter, $video, $canvas);
  const updateNotes = setupNotes($chapter);

  const frame = [$media, ...$dream];

  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: $chapter,
      start: "top top",
      end: "+=12000",
      pin: true,
      scrub: 1
    }
  });

  const isFirst = index === 0;
  const openFrom = isFirst ? "circle(0% at 50% 80%)" : "inset(12% 14% 12% 14% round 28px)";
  const openTo = isFirst ? "circle(150% at 50% 80%)" : "inset(0% 0% 0% 0% round 0px)";
  const closeTo = isFirst ? "circle(25% at 50% 50%)" : "inset(20% 22% 20% 22% round 28px)";

  timeline.fromTo(frame, { clipPath: openFrom }, { clipPath: openTo, duration: isFirst ? 1.6 : 1, ease: "power2.inOut" });

  const scrub = { progress: 0 };
  timeline.fromTo($notesBox, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.6);
  timeline.to(scrub, {
    progress: 1,
    duration: 8,
    ease: "none",
    onUpdate: () => {
      render(scrub.progress);
      updateNotes(scrub.progress);
    }
  });
  timeline.to($notesBox, { autoAlpha: 0, duration: 0.8 });

  const layout = $chapter.dataset.layout || "center";
  const keepsVideo = layout !== "center";

  if (layout === "split" || layout === "split-right") {
    const side = layout === "split" ? "inset(16% 52% 16% 7% round 4px)" : "inset(16% 7% 16% 52% round 4px)";
    timeline.to(frame, { clipPath: side, duration: 1.4, ease: "power3.inOut" }, "<");
    timeline.addLabel("side", "<");
  } else if (layout === "over") {
    timeline.fromTo($media,
      { filter: `${dreamFilter} blur(0px) brightness(1)` },
      { filter: `${dreamFilter} blur(6px) brightness(0.45)`, duration: 1.4, ease: "power2.inOut", immediateRender: false },
      "<"
    );
  } else {
    timeline.fromTo($media,
      { filter: `${dreamFilter} blur(0px)` },
      { filter: `${dreamFilter} blur(12px)`, duration: 1.6, ease: "power2.inOut", immediateRender: false },
      "<"
    );
    timeline.to(frame, { clipPath: closeTo, autoAlpha: 0, duration: 1.6, ease: "power2.inOut" }, "<");
  }

  const titleWords = $title ? maskWords($title) : [];
  timeline.addLabel("text", "-=0.7");
  if ($title) {
    timeline.from(titleWords, { yPercent: 115, duration: 1, stagger: 0.07, ease: "power3.out" }, "text");
  }
  if ($body) {
    timeline.from($body, { autoAlpha: 0, y: 20, duration: 0.7, ease: "power2.out" }, "text+=0.5");
  }
  if ($equalizer) {
    setupEqualizer($equalizer, $title, timeline);
  }

  if ($object) {
    buildObject($object, frame, timeline);
  }

  if ($besideSpread) {
    timeline.to(frame, { autoAlpha: 0, scale: 0.97, duration: 1, ease: "power2.inOut" }, "side+=1.1");
    timeline.addLabel("spread", "side+=1.7");
    timeline.set($besideSpread, { autoAlpha: 1 }, "spread");
    buildSpread($besideSpread, timeline);
  }
  if ($explain) {
    setupExplain($text, $explain, timeline);
  }

  timeline.to({}, { duration: 0.8 });

  timeline.addLabel("out");
  if ($title) {
    timeline.to(titleWords, { yPercent: -115, duration: 0.6, stagger: 0.02, ease: "power2.in" }, "out");

    timeline.to($title, { autoAlpha: 0, duration: 0.2 }, "out+=0.7");
  }
  if ($body) {
    timeline.to($body, { autoAlpha: 0, y: -20, duration: 0.5, ease: "power2.in" }, "out");
  }
  if ($equalizer) {
    timeline.to($equalizer, { autoAlpha: 0, duration: 0.8 }, "out");
  }
  if (keepsVideo && $title) {
    timeline.to(frame, { autoAlpha: 0, duration: 0.9, ease: "power2.inOut" }, "out");
  }
  if ($object) {
    timeline.to($object, { autoAlpha: 0, y: -30, duration: 0.9, ease: "power2.in" }, "out");
  }
  if ($explain) {
    timeline.to($explain, { autoAlpha: 0, y: -24, duration: 0.7, ease: "power2.in" }, "out");
  }
  if ($besideSpread) {
    timeline.to($besideSpread, { autoAlpha: 0, y: -24, duration: 0.7, ease: "power2.in" }, "out");
  }

  if ($spread) {
    timeline.addLabel("spread", $title ? "out+=0.5" : "out");
    timeline.set($spread, { autoAlpha: 1 }, "spread");
    buildSpread($spread, timeline);

    if (!$title && keepsVideo) {
      timeline.to(frame, { autoAlpha: 0, duration: 0.9, ease: "power2.inOut" }, ">-0.8");
    }
  } else {
    timeline.to({}, { duration: 0.6 });
  }
};

const init = () => {
  gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin, Draggable, Flip, ScrollToPlugin);

  ScrollTrigger.clearScrollMemory("manual");
  window.addEventListener("beforeunload", () => window.scrollTo(0, 0));

  document.body.classList.add(`mode-${MODE}`);

  startIntro();
  startFeather();
  $chapters.forEach(setupChapter);
  startEnd();

  startHeadphones();
  startBook();
  startMemories();
  startDrawing();

  startAtmosphere();
  startExtra();
};

init();
