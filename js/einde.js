import { maskWords, jumpTo } from "./sfeer.js";

const $section = document.querySelector(".end");
const $zoom = $section.querySelector(".end-zoom");
const $video = $section.querySelector(".end-video");
const $screen = $section.querySelector(".end-screen");
const $screenColor = $section.querySelector(".end-screen-color");
const $inner = $section.querySelector(".end-inner");
const $orb = $section.querySelector(".orb");
const $endText = $section.querySelector(".end-text");
const $notesBox = $section.querySelector(".end-notes");
const $againButton = $section.querySelector(".again-button");

const TV = { left: 0.167, right: 0.836, top: 0.198, bottom: 0.898 };
const VIDEO_WIDTH = 1920;
const VIDEO_HEIGHT = 1080;
const VIDEO_FALLBACK = 14;
const NOTES_END = 0.7;

const playhead = { time: 0 };
let lastTime = -1;
let activeNote = -1;
const notes = [...$section.querySelectorAll(".note")].map(($note) => ({
  $note: $note,
  at: Number($note.dataset.at),
  words: maskWords($note),
  $strike: $note.querySelector("del")
}));

const measure = () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const cover = Math.max(width / VIDEO_WIDTH, height / VIDEO_HEIGHT);
  const videoWidth = VIDEO_WIDTH * cover;
  const videoHeight = VIDEO_HEIGHT * cover;
  const offsetX = (width - videoWidth) / 2;
  const offsetY = (height - videoHeight) / 2;

  const tvX = offsetX + TV.left * videoWidth;
  const tvY = offsetY + TV.top * videoHeight;
  const tvWidth = (TV.right - TV.left) * videoWidth;
  const tvHeight = (TV.bottom - TV.top) * videoHeight;

  const scale = Math.max(width / tvWidth, height / tvHeight);

  return {
    x: tvX,
    y: tvY,
    width: tvWidth,
    height: tvHeight,
    scale: scale,
    zoomX: width / 2 - (tvX + tvWidth / 2) * scale,
    zoomY: height / 2 - (tvY + tvHeight / 2) * scale
  };
};

const placeScreen = () => {
  const box = measure();
  gsap.set($screen, { left: box.x, top: box.y, width: box.width, height: box.height });

  gsap.set($inner, {
    scale: 1 / box.scale,
    x: (box.width - window.innerWidth / box.scale) / 2,
    y: (box.height - window.innerHeight / box.scale) / 2
  });
};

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

const updateNotes = (progress) => {
  let index = -1;
  notes.forEach((note, i) => {
    if (progress >= note.at && progress < NOTES_END) {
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

  gsap.to($notesBox, { autoAlpha: index >= 0 ? 1 : 0, duration: 0.6, overwrite: "auto" });
};

const updateVideo = () => {
  const duration = $video.duration || VIDEO_FALLBACK;

  if ($video.readyState > 0 && Math.abs(playhead.time - lastTime) > 0.015) {
    $video.currentTime = playhead.time;
    lastTime = playhead.time;
  }
  updateNotes(playhead.time / duration);
};

const makeFade = () => {
  const $fade = document.createElement("div");
  $fade.className = "again-fade";
  document.body.appendChild($fade);
  return $fade;
};

const watchAgain = ($fade) => {
  const again = gsap.timeline();
  again.to($fade, { autoAlpha: 1, duration: 1, ease: "power2.inOut" });
  again.call(() => jumpTo(0));
  again.to($fade, { autoAlpha: 0, duration: 1.6, ease: "power2.inOut" }, "+=0.5");
};

const setupScroll = () => {
  gsap.set($endText, { autoAlpha: 0, y: 16 });

  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: $section,
      start: "top top",
      end: "+=5200",
      pin: true,
      scrub: 1.5,
      invalidateOnRefresh: true,
      onRefresh: placeScreen
    }
  });

  timeline.fromTo($video,
    { clipPath: "inset(12% 14% 12% 14% round 28px)" },
    { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1, ease: "power2.inOut" }
  );

  timeline.to(playhead, {
    time: () => ($video.duration || VIDEO_FALLBACK) - 0.05,
    duration: 8,
    onUpdate: updateVideo
  }, 0.3);

  timeline.addLabel("zoom", "-=0.5");
  timeline.to($zoom, {
    x: () => measure().zoomX,
    y: () => measure().zoomY,
    scale: () => measure().scale,
    duration: 3.4,
    ease: "power2.inOut"
  }, "zoom");

  timeline.fromTo($screen,
    { autoAlpha: 0, filter: "blur(6px)" },
    { autoAlpha: 1, filter: "blur(0px)", duration: 1, ease: "power1.inOut" },
    "zoom+=0.3"
  );
  timeline.to($video, { filter: "blur(4px)", duration: 0.8, ease: "power1.inOut" }, "zoom+=0.2");

  timeline.to($video, { autoAlpha: 0, duration: 1.4, ease: "power1.inOut" }, "zoom+=1.6");
  timeline.to($screenColor, { autoAlpha: 0, duration: 1.8, ease: "power1.inOut" }, "zoom+=1.6");

  timeline.to($endText, { autoAlpha: 0.65, y: 0, duration: 1, ease: "power2.out" }, "zoom+=3.2");
  timeline.fromTo($againButton, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power2.out" }, "zoom+=3.6");
  timeline.to({}, { duration: 0.6 });
};

const startBreathing = () => {
  const breathing = gsap.timeline({ repeat: -1 });
  breathing.to($orb, { scale: 1.08, duration: 4, ease: "sine.inOut" });
  breathing.to($orb, { scale: 1, duration: 4, ease: "sine.inOut" });
};

export const startEnd = () => {
  placeScreen();
  window.addEventListener("resize", placeScreen);
  setupScroll();
  startBreathing();

  const $fade = makeFade();
  $againButton.addEventListener("click", () => watchAgain($fade));
};
