import { typeInto, setScrollLimit } from "./sfeer.js";

const $section = document.querySelector(".headphones");
const $startButton = $section.querySelector(".start-button");
const $webcam = $section.querySelector(".webcam");
const $camera = $webcam.parentElement;
const $points = $section.querySelector(".points");
const $circle = $section.querySelector(".circle");
const $title = $section.querySelector(".hp-top h2");
const $intro = $section.querySelector(".hp-bottom p");
const $busyText = $section.querySelectorAll(".hp-top, .hp-bottom");
const $breatheText = $section.querySelector(".breathe-text");
const $quietText = $section.querySelector(".quiet-text");
const $hint = $section.querySelector(".hp-hint");
const $keepScrolling = $section.querySelector(".keep-scrolling");

const $guide = $section.querySelector(".hp-guide");
const $guideStart = $guide.querySelector(".hp-guide-start");
const $guideWait = $guide.querySelector(".hp-guide-wait");

const $altPanel = $section.querySelector(".hp-alt");
const $altHold = $section.querySelector(".alt-hold");

const MIN_CONFIDENCE = 0.2;
const POINTS = 120;
const QUIET_SECONDS = 3;

const BREATH_PHASES = [
  { word: "breathe in", seconds: 4 },
  { word: "hold", seconds: 2 },
  { word: "breathe out", seconds: 4 },
  { word: "hold", seconds: 2 }
];
const BREATH_SECONDS = BREATH_PHASES.reduce((total, phase) => total + phase.seconds, 0);

const BREATH_COLORS = {
  ring: "rgba(240, 190, 220, 0.22)",
  dot: "#f3f1ee",
  inside: "#f3e3ef",
  waterTop: "#efc3df",
  waterBottom: "#944692",
  face: "#3a1846"
};

const STATE_LOADING = "loading";
const STATE_READY = "ready";
const STATE_BUSY = "busy";
const STATE_QUIET = "quiet";
const STATE_DONE = "done";

const clock = new Audio("assets/sounds-koptelefoon/clock.mp3");
const city = new Audio("assets/sounds-koptelefoon/city.mp3");
const talking = new Audio("assets/sounds-koptelefoon/talking.mp3");
const calm = new Audio("assets/sounds-koptelefoon/calm-music.mp3");
const sounds = [clock, city, talking, calm];

let currentState = STATE_LOADING;
let bodyPose;
let poses = [];

let isModelReady = false;
let isModelFailed = false;
let isKeyboardMode = false;
let isGuideShown = false;
let isGuideRead = false;
let isStarted = false;
let isQuietFound = false;
let isDone = false;
let quietSince = null;

const levels = { clock: 0, city: 0, talking: 0, chaos: 0 };
const hit = { amount: 0 };

const mix = { quiet: 0 };

const setState = (newState) => {
  if (currentState === newState) {
    return;
  }
  currentState = newState;
  $section.dataset.state = newState;
  console.log("koptelefoon state:", newState);
};

const getPoint = (pose, name) => {
  return pose.keypoints.find((point) => point.name === name);
};

const getDistance = (a, b) => {
  return Math.hypot(a.x - b.x, a.y - b.y);
};

const handCloseness = (wrist, ear, shoulderWidth) => {
  if (wrist.confidence < MIN_CONFIDENCE || ear.confidence < MIN_CONFIDENCE) {
    return 0;
  }

  const ratio = getDistance(wrist, ear) / shoulderWidth;

  if (!Number.isFinite(ratio)) {
    return 0;
  }

  const closeness = gsap.utils.mapRange(0.5, 1.5, 1, 0, ratio);
  return gsap.utils.clamp(0, 1, closeness);
};

const getBreathPhase = (time) => {
  let t = ((time % BREATH_SECONDS) + BREATH_SECONDS) % BREATH_SECONDS;
  const progress = t / BREATH_SECONDS;

  for (let i = 0; i < BREATH_PHASES.length; i++) {
    const phase = BREATH_PHASES[i];

    if (t < phase.seconds) {
      const amount = t / phase.seconds;
      const smooth = (1 - Math.cos(amount * Math.PI)) / 2;

      let breath = 0;
      if (i === 0) breath = smooth;
      if (i === 1) breath = 1;
      if (i === 2) breath = 1 - smooth;
      if (i === 3) breath = 0;

      return { word: phase.word, breath, progress };
    }

    t -= phase.seconds;
  }

  return { word: BREATH_PHASES[0].word, breath: 0, progress: 0 };
};

const isOnScreen = () => {
  const box = $section.getBoundingClientRect();
  return box.top < window.innerHeight * 0.5 && box.bottom > window.innerHeight * 0.5;
};

const preload = async () => {
  try {
    bodyPose = await ml5.bodyPose("MoveNet");
    console.log("BodyPose is geladen");
  } catch (error) {
    console.error("BodyPose laadt niet:", error);
    isModelFailed = true;
  }

  $startButton.disabled = false;
  $startButton.textContent = "Start";
  isModelReady = true;
  setState(STATE_READY);
  tryStart();
};

const setup = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 }
    });
    $webcam.srcObject = stream;
    await $webcam.play();

    $webcam.width = $webcam.videoWidth;
    $webcam.height = $webcam.videoHeight;
    $points.width = $webcam.videoWidth;
    $points.height = $webcam.videoHeight;

    bodyPose.detectStart($webcam, gotPoses);
  } catch (error) {
    console.error("Webcam werkt niet:", error);
    startKeyboardMode();
  }
};

const gotPoses = (results) => {
  poses = results;
  measureEars();
  drawPoints();
};

const measureEars = () => {
  if (poses.length === 0) {
    return;
  }

  const pose = poses[0];

  const leftShoulder = getPoint(pose, "left_shoulder");
  const rightShoulder = getPoint(pose, "right_shoulder");
  const leftWrist = getPoint(pose, "left_wrist");
  const rightWrist = getPoint(pose, "right_wrist");
  const leftEar = getPoint(pose, "left_ear");
  const rightEar = getPoint(pose, "right_ear");

  if (leftShoulder.confidence < MIN_CONFIDENCE || rightShoulder.confidence < MIN_CONFIDENCE) {
    return;
  }

  const shoulderWidth = getDistance(leftShoulder, rightShoulder);
  const left = handCloseness(leftWrist, leftEar, shoulderWidth);
  const right = handCloseness(rightWrist, rightEar, shoulderWidth);
  const earsCovered = (left + right) / 2;

  setState(earsCovered > 0.8 ? STATE_QUIET : STATE_BUSY);

  gsap.to(mix, {
    quiet: earsCovered,
    duration: 0.8,
    overwrite: true
  });
};

const drawPoints = () => {
  const ctx = $points.getContext("2d");
  ctx.clearRect(0, 0, $points.width, $points.height);

  if (poses.length === 0) {
    return;
  }

  poses[0].keypoints.forEach((point) => {
    if (point.confidence < MIN_CONFIDENCE) {
      return;
    }

    let color = "white";
    let size = 5;

    if (["left_wrist", "right_wrist", "left_ear", "right_ear"].includes(point.name)) {
      color = "red";
      size = 10;
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
    ctx.fill();
  });
};

const cover = (isCovering) => {
  if (!isKeyboardMode || currentState === STATE_DONE) {
    return;
  }
  $altHold.classList.toggle("is-holding", isCovering);
  setState(isCovering ? STATE_QUIET : STATE_BUSY);

  gsap.to(mix, {
    quiet: isCovering ? 1 : 0,
    duration: isCovering ? 3.5 : 1.2,
    ease: isCovering ? "sine.inOut" : "power2.out",
    overwrite: true
  });
};

const startKeyboardMode = () => {
  if (isKeyboardMode) {
    return;
  }
  isKeyboardMode = true;
  setState(STATE_BUSY);
  gsap.to($camera, { autoAlpha: 0, duration: 0.4 });
  gsap.to($altPanel, { autoAlpha: 1, duration: 0.6 });
  gsap.fromTo($altPanel, { y: 20 }, { y: 0, duration: 0.6, ease: "power3.out" });
};

const handleKeyDown = (event) => {

  if (isKeyboardMode && event.code === "Space" && isOnScreen()) {
    event.preventDefault();
    if (!event.repeat && currentState !== STATE_DONE) {
      cover(true);
    }
  }
};

const handleKeyUp = (event) => {
  if (isKeyboardMode && event.code === "Space") {
    cover(false);
  }
};

const openGuide = () => {
  gsap.to($guide, { autoAlpha: 1, duration: 0.4 });
  gsap.fromTo($guide.querySelectorAll("h3, li, .hp-guide-note, .hp-guide-actions"),
    { autoAlpha: 0, y: 24 },
    { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.07, ease: "power3.out" }
  );

  $guideStart.focus();
};

const closeGuide = () => {
  gsap.to($guide, { autoAlpha: 0, duration: 0.3 });
  $startButton.focus();
};

const handleGuideStart = () => {
  isGuideRead = true;
  tryStart();
};

const tryStart = () => {
  if (!isGuideRead || isStarted) {
    return;
  }
  if (!isModelReady) {
    $guideWait.textContent = "One moment, the camera is loading...";
    return;
  }
  startNoise();
};

const playSounds = () => {
  sounds.forEach((sound) => {
    sound.play().catch(() => {
      const unlock = () => {
        if (!isQuietFound) {
          sounds.forEach((item) => item.play().catch(() => {}));
        }
      };
      window.addEventListener("pointerdown", unlock, { once: true });
      window.addEventListener("keydown", unlock, { once: true });
    });
  });
};

const startNoise = () => {
  closeGuide();
  gsap.to($camera, { autoAlpha: 1, duration: 0.6 });
  isStarted = true;
  $startButton.disabled = true;
  setState(STATE_BUSY);

  if (isModelFailed) {
    startKeyboardMode();
  } else {
    setup();
  }

  playSounds();

  const noise = gsap.timeline();
  const addSound = (position) => {
    noise.fromTo(hit, { amount: 1 }, { amount: 0, duration: 1.2, ease: "power2.out" }, position);
  };

  addSound(0);
  noise.to(levels, { clock: 0.7, duration: 3 }, 0);
  addSound(5);
  noise.to(levels, { city: 0.7, duration: 3 }, 5);
  addSound(11);
  noise.to(levels, { talking: 0.6, duration: 3 }, 11);
  addSound(17);
  noise.to(levels, { chaos: 1, duration: 4 }, 17);
};

const checkQuiet = () => {
  if (currentState !== STATE_QUIET) {
    quietSince = null;
    return;
  }

  if (quietSince === null) {
    quietSince = gsap.ticker.time;
  }

  if (gsap.ticker.time - quietSince > QUIET_SECONDS && mix.quiet > 0.95) {
    foundQuiet();
  }
};

const foundQuiet = () => {
  if (isQuietFound) {
    return;
  }
  isQuietFound = true;
  gsap.delayedCall(2.5, stopTest);
};

const stopTest = () => {
  isDone = true;
  setState(STATE_DONE);

  if (bodyPose) {
    bodyPose.detectStop();
  }
  if ($webcam.srcObject) {
    $webcam.srcObject.getTracks().forEach((track) => track.stop());
  }
  gsap.to([$camera, $breatheText, $altPanel], { autoAlpha: 0, duration: 1 });
  setScrollLimit(null);

  gsap.to(sounds, {
    volume: 0,
    duration: 2,
    onComplete: () => sounds.forEach((sound) => sound.pause())
  });

  gsap.set($keepScrolling, { autoAlpha: 1 });
  gsap.from($keepScrolling, { autoAlpha: 0, y: 20, duration: 1.2, ease: "power3.out", delay: 0.6 });
  gsap.fromTo($keepScrolling.querySelector(".scroll-line"),
    { scaleY: 0, transformOrigin: "50% 0%" },
    { scaleY: 1, duration: 1.4, ease: "power2.inOut", repeat: -1, repeatDelay: 0.4, delay: 1.2 }
  );
};

const updateVolumes = () => {
  const noiseVolume = 1 - mix.quiet;
  const louder = 1 + levels.chaos * 0.4;

  clock.volume = Math.min(1, levels.clock * louder) * noiseVolume;
  city.volume = Math.min(1, levels.city * louder) * noiseVolume;
  talking.volume = Math.min(1, levels.talking * louder) * noiseVolume;
  calm.volume = mix.quiet * 0.8;
};

const resizeCircle = () => {
  $circle.width = window.innerWidth;
  $circle.height = window.innerHeight;
};

const getBallPath = (centerX, centerY, ballRadius, time, loudness, totalNoise) => {
  const path = new Path2D();

  for (let i = 0; i <= POINTS; i++) {
    const angle = (i / POINTS) * Math.PI * 2;

    const clockWave = Math.sin(angle * 24 + time * 8) * 6 * levels.clock;

    const spikeCount = 7 + Math.round(levels.chaos * 4);
    const citySpikes = Math.pow(Math.abs(Math.sin(angle * spikeCount + time * (1.5 + levels.chaos * 3))), 12) * 50 * levels.city * (1 + levels.chaos * 0.8);

    const talkWobble = (Math.sin(angle * 3 + time * 1.2) * 12 + Math.sin(angle * 5 - time * 0.8) * 6) * levels.talking;

    const jitter = gsap.utils.random(-1, 1) * totalNoise * (2 + levels.chaos * 4);

    const r = ballRadius + (clockWave + citySpikes + talkWobble) * loudness * (1 + hit.amount * 0.6) + jitter;
    const x = centerX + Math.cos(angle) * r;
    const y = centerY + Math.sin(angle) * r;

    if (i === 0) {
      path.moveTo(x, y);
    } else {
      path.lineTo(x, y);
    }
  }

  path.closePath();
  return path;
};

const drawCalmFace = (c, x, y, size) => {
  [-1, 1].forEach((side) => {
    c.beginPath();
    c.arc(x + side * size * 0.16, y, size * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
  });

  c.beginPath();
  c.arc(x, y + size * 0.02, size * 0.12, 0.3 * Math.PI, 0.7 * Math.PI);
  c.stroke();
};

const drawStressedFace = (c, x, y, size, time) => {
  const eye = size * 0.06;

  [-1, 1].forEach((side) => {
    const eyeX = x + side * size * 0.16;
    c.beginPath();
    c.moveTo(eyeX - side * eye, y - eye);
    c.lineTo(eyeX + side * eye, y);
    c.lineTo(eyeX - side * eye, y + eye);
    c.stroke();
  });

  c.beginPath();
  for (let i = 0; i <= 6; i++) {
    const mouthX = x - size * 0.12 + (i / 6) * size * 0.24;
    const mouthY = y + size * 0.14 + (i % 2 === 0 ? -1 : 1) * size * 0.025 + Math.sin(time * 20 + i) * size * 0.006;
    if (i === 0) {
      c.moveTo(mouthX, mouthY);
    } else {
      c.lineTo(mouthX, mouthY);
    }
  }
  c.stroke();
};

const drawCircle = () => {
  const c = $circle.getContext("2d");
  const width = $circle.width;
  const height = $circle.height;
  const radius = Math.min(width, height) * 0.2;
  const time = gsap.ticker.time;

  const quiet = mix.quiet;
  const loudness = 1 - quiet;
  const allLevels = levels.clock + levels.city + levels.talking + levels.chaos;
  const totalNoise = allLevels * loudness;
  const busyAmount = gsap.utils.clamp(0, 1, allLevels / 2.4);
  const stress = busyAmount * loudness;

  const { breath, progress } = getBreathPhase(time);

  const centerX = width / 2 + gsap.utils.random(-1, 1) * totalNoise * 5;
  const centerY = height / 2 + gsap.utils.random(-1, 1) * totalNoise * 5;
  const ballRadius = radius * (1 + breath * 0.2 * quiet + hit.amount * 0.07 * loudness);

  const busyColor = gsap.utils.interpolate("#ffbe3c", "#ff463c", gsap.utils.clamp(0, 1, levels.city * 2));
  const noisyBackground = gsap.utils.interpolate("#1c0b26", "#3a1424", busyAmount);
  const background = gsap.utils.interpolate(noisyBackground, "#4a1c4f", quiet);

  const insideColor = gsap.utils.interpolate(BREATH_COLORS.inside, "#f7e4dc", stress);
  const waterTop = gsap.utils.interpolate(BREATH_COLORS.waterTop, busyColor, stress);
  const waterBottom = gsap.utils.interpolate(BREATH_COLORS.waterBottom, "#8a1c3a", stress);
  const ringColor = gsap.utils.interpolate(BREATH_COLORS.ring, "rgba(255, 110, 80, 0.28)", stress);
  const glowColor = gsap.utils.interpolate("rgba(240, 190, 220, 0.45)", "rgba(255, 90, 60, 0.45)", stress);

  c.clearRect(0, 0, width, height);
  const fade = c.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height) * 0.55);
  fade.addColorStop(0, background);
  fade.addColorStop(0.55, gsap.utils.interpolate(background, "rgba(0, 0, 0, 0)", 0.4));
  fade.addColorStop(1, "rgba(0, 0, 0, 0)");
  c.fillStyle = fade;
  c.fillRect(0, 0, width, height);

  const ringRadius = ballRadius + radius * 0.2;
  const ringWidth = radius * 0.16;

  c.beginPath();
  c.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
  c.strokeStyle = ringColor;
  c.lineWidth = ringWidth;
  c.stroke();

  const ball = getBallPath(centerX, centerY, ballRadius, time, loudness, totalNoise);

  c.save();
  c.fillStyle = insideColor;
  c.shadowColor = glowColor;
  c.shadowBlur = radius * 0.4;
  c.fill(ball);
  c.restore();

  c.save();
  c.clip(ball);

  const fill = gsap.utils.interpolate(0.45, 0.25 + breath * 0.6, quiet);
  const waterY = centerY + ballRadius - ballRadius * 2 * fill;
  const waveHeight = ballRadius * (0.035 + stress * 0.12);
  const waveSpeed = 1.6 + stress * 5;
  const bottom = centerY + ballRadius * 1.5;

  c.beginPath();
  c.moveTo(centerX - ballRadius * 1.5, bottom);

  for (let x = -ballRadius * 1.5; x <= ballRadius * 1.5; x += 4) {
    const wave = Math.sin(x / ballRadius * 3 + time * waveSpeed) * waveHeight
      + Math.sin(x / ballRadius * 5 - time * waveSpeed * 0.7) * waveHeight * 0.5;
    c.lineTo(centerX + x, waterY + wave);
  }

  c.lineTo(centerX + ballRadius * 1.5, bottom);
  c.closePath();

  const water = c.createLinearGradient(0, waterY, 0, centerY + ballRadius);
  water.addColorStop(0, waterTop);
  water.addColorStop(1, waterBottom);
  c.fillStyle = water;
  c.fill();

  const faceY = Math.min(waterY + ballRadius * 0.32, centerY + ballRadius * 0.55);

  c.strokeStyle = BREATH_COLORS.face;
  c.lineWidth = Math.max(2, ballRadius * 0.025);
  c.lineCap = "round";
  c.lineJoin = "round";

  c.globalAlpha = 1 - stress;
  drawCalmFace(c, centerX, faceY, ballRadius);
  c.globalAlpha = stress;
  drawStressedFace(c, centerX, faceY, ballRadius, time);
  c.globalAlpha = 1;

  c.restore();

  if (stress > 0.01) {
    c.globalAlpha = stress;
    c.strokeStyle = busyColor;
    c.lineWidth = 2 + stress * 2;
    c.stroke(ball);
    c.globalAlpha = 1;
  }

  if (quiet > 0.01) {
    const dotAngle = -Math.PI / 2 + progress * Math.PI * 2;

    c.save();
    c.globalAlpha = quiet;
    c.beginPath();
    c.arc(
      centerX + Math.cos(dotAngle) * ringRadius,
      centerY + Math.sin(dotAngle) * ringRadius,
      ringWidth * 0.38,
      0,
      Math.PI * 2
    );
    c.fillStyle = BREATH_COLORS.dot;
    c.shadowColor = "rgba(243, 241, 238, 0.8)";
    c.shadowBlur = ringWidth * 0.6;
    c.fill();
    c.restore();
  }
};

const updateText = () => {
  const word = getBreathPhase(gsap.ticker.time).word;
  if ($breatheText.textContent !== word) {
    $breatheText.textContent = word;
  }

  const busyAmount = gsap.utils.clamp(0, 1, 1 - mix.quiet * 2);
  const calmAmount = gsap.utils.clamp(0, 1, mix.quiet * 2 - 1);
  const fullyQuiet = gsap.utils.clamp(0, 1, gsap.utils.mapRange(0.8, 1, 0, 1, mix.quiet));
  gsap.set($breatheText, { opacity: calmAmount });
  gsap.set($quietText, { opacity: fullyQuiet });
  gsap.set($busyText, { opacity: busyAmount });

  if (isStarted) {
    gsap.set($startButton, { autoAlpha: 0 });
  }

  const showHint = isStarted && !isKeyboardMode && currentState !== STATE_DONE;
  gsap.set($hint, { opacity: showHint ? 1 - mix.quiet : 0 });
};

const draw = () => {

  if (!isDone) {
    updateVolumes();
    checkQuiet();
  }
  drawCircle();
  updateText();
};

const setupScroll = () => {
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: $section,
      start: "top top",
      end: "+=3000",
      pin: true,
      scrub: 1
    }
  });

  timeline.fromTo($circle,
    { clipPath: "inset(12% 14% 12% 14% round 28px)" },
    { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1, ease: "power2.inOut" }
  );

  typeInto(timeline, $title, ">", 0.06);
  timeline.from($intro, { autoAlpha: 0, y: 16, duration: 0.8 });
  timeline.from($startButton, { autoAlpha: 0, y: 16, duration: 0.8 });

  timeline.call(() => {
    if (timeline.scrollTrigger.direction > 0 && !isGuideShown && !isStarted) {
      isGuideShown = true;
      openGuide();
    }
  });

  timeline.to({}, { duration: 1 });

  ScrollTrigger.sort();
  ScrollTrigger.refresh();

  gsap.set($hint, { x: 0, xPercent: -50 });
  const nudge = gsap.timeline({ paused: true });
  nudge.to([$startButton, $hint], { scale: 1.08, duration: 0.15, ease: "power2.out" });
  nudge.to([$startButton, $hint], { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" });

  setScrollLimit(
    () => timeline.scrollTrigger.end - 1,
    () => {
      if (!nudge.isActive()) {
        nudge.restart();
      }

      if (!isGuideShown && !isStarted) {
        isGuideShown = true;
        openGuide();
      }
    }
  );
};

export const startHeadphones = () => {

  sounds.forEach((sound) => {
    sound.loop = true;
    sound.volume = 0;
  });

  $section.dataset.state = currentState;
  gsap.set($camera, { autoAlpha: 0 });
  resizeCircle();

  window.addEventListener("resize", resizeCircle);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  $altHold.addEventListener("pointerdown", () => cover(true));
  $altHold.addEventListener("pointerup", () => cover(false));
  $altHold.addEventListener("pointerleave", () => cover(false));
  $startButton.addEventListener("click", openGuide);
  $guideStart.addEventListener("click", handleGuideStart);

  setupScroll();
  preload();
  gsap.ticker.add(draw);
};
