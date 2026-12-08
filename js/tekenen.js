import { typeInto, setScrollLimit } from "./sfeer.js";

const $section = document.querySelector(".drawing");
const $startButton = $section.querySelector(".start-button");
const $stage = $section.querySelector(".drawing-stage");
const $title = $section.querySelector(".drawing-hint");
const $help = $section.querySelector(".drawing-help");
const $keep = $section.querySelector(".draw-keep");
const $colored = $section.querySelector(".drawing-colored");

const $webcam = $section.querySelector(".webcam");
const $camera = $webcam.parentElement;
const $points = $section.querySelector(".points");

const $svg = $section.querySelector(".drawing-svg");
const $finger = $section.querySelector(".finger");
const $myFlower = $section.querySelector(".my-flower");
const $flowerInk = $section.querySelector("#flower-ink");
const $progressTrack = $section.querySelector(".progress-track");
const $progressRing = $section.querySelector(".progress-ring");
const $progressDot = $section.querySelector(".progress-dot");

const $coloring = $section.querySelector(".coloring");
const $artLine = $coloring.querySelector(".art-line-image");
const $artColor = $coloring.querySelector(".art-color-image");
const $revealDot = $coloring.querySelector(".line-reveal-dot");
const $paintDabs = $section.querySelector(".paint-dabs");

const $guide = $section.querySelector(".draw-guide");
const $guideStart = $guide.querySelector(".hp-guide-start");
const $guideWait = $guide.querySelector(".hp-guide-wait");

const $altPanel = $section.querySelector(".draw-alt");

const SVG_NS = "http://www.w3.org/2000/svg";
const WIDTH = 680;
const HEIGHT = 340;
const PINCH_LIMIT = 0.35;
const FIST_LIMIT = 1.3;
const POINTS_GOAL = 480;
const LINE_START = 220;
const LINE_LENGTH = 240;
const VASE = { x: 343, y: 223 };

const STATE_LOADING = "loading";
const STATE_READY = "ready";
const STATE_WAITING = "waiting";
const STATE_DRAWING = "drawing";
const STATE_CLEARING = "clearing";

const ILLU_SIZE = 1254;
const INK = [29, 22, 48];
const CREAM = [251, 231, 198];
const WHITE = [255, 255, 255];

const ILLU_COLORS = [
  [[278, 98, 1061, 743], "#bcd3f3", "sky"],
  [[278, 183, 578, 308], "#fffaf2", "cloud"],
  [[862, 262, 1061, 384], "#fffaf2", "cloud"],
  [[251, 80, 1080, 762], "#2b3f86"],
  [[281, 30, 1130, 818], "#b291dd"],
  [[201, 281, 537, 818], "#4a78c8"],
  [[1038, 366, 1184, 931], "#4a78c8"],
  [[298, 0, 1078, 50], "#4a78c8"],
  [[749, 827, 820, 875], "#4a78c8"],
  [[112, 406, 289, 880], "#f6b48a", "dots"],
  [[0, 0, 60, 518], "#f39aa6", "curtain"],
  [[31, 0, 172, 523], "#ec7f88", "curtain"],
  [[50, 0, 246, 532], "#f39aa6", "curtain"],
  [[103, 0, 296, 534], "#ec7f88", "curtain"],
  [[0, 520, 118, 610], "#2b3f86"],
  [[0, 604, 21, 867], "#f39aa6", "curtain"],
  [[2, 612, 103, 1152], "#ec7f88", "curtain"],
  [[71, 618, 140, 912], "#f39aa6", "curtain"],
  [[1167, 0, 1213, 288], "#ec7f88", "curtain"],
  [[522, 677, 745, 954], "#f6b48a", "vase"],
  [[563, 948, 705, 979], "#ec7f88"],
  [[827, 780, 978, 945], "#fbe7c6", "cup"],
  [[980, 809, 1043, 909], "#4a78c8"],
  [[984, 832, 1019, 886], "#4a78c8"],
  [[791, 928, 1018, 986], "#8fb0e6"],
  [[200, 799, 489, 855], "#2b3f86"],
  [[311, 828, 490, 904], "#4a78c8"],
  [[175, 834, 503, 922], "#fbe7c6"],
  [[310, 885, 503, 974], "#f39aa6"],
  [[152, 887, 308, 974], "#fbe7c6"],
  [[49, 827, 1183, 1071], "#ec7f88", "table"],
  [[47, 979, 703, 1140], "#c9606f"]
];

let currentState = STATE_LOADING;
let handPose;
let hands = [];

let isModelReady = false;
let isModelFailed = false;
let isMouseMode = false;
let isGuideShown = false;
let isGuideRead = false;
let isStarted = false;
let isPinching = false;
let isFist = false;
let isDone = false;
let isColored = false;
let isFinished = false;

let $currentLine = null;
let points = [];
let drawnPoints = 0;

const pen = { x: -20, y: -20 };
const ring = { progress: 0 };

const setState = (newState) => {
  if (currentState === newState) {
    return;
  }
  currentState = newState;
  $section.dataset.state = newState;
  console.log("tekenen state:", newState);
};

const getHandPoint = (hand, name) => {
  return hand.keypoints.find((point) => point.name === name);
};

const getDistance = (a, b) => {
  return Math.hypot(a.x - b.x, a.y - b.y);
};

const getHandSize = (hand) => {
  const wrist = getHandPoint(hand, "wrist");
  const middleBase = getHandPoint(hand, "middle_finger_mcp");
  return getDistance(wrist, middleBase);
};

const toSvg = (point) => {
  const x = (1 - point.x / $webcam.videoWidth) * WIDTH;
  const y = (point.y / $webcam.videoHeight) * HEIGHT;
  return { x: x, y: y };
};

const clientToSvg = (event) => {
  const point = $svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  return point.matrixTransform($svg.getScreenCTM().inverse());
};

const hex = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));

const mixColor = (from, to, amount) => from.map((value, i) => value + (to[i] - value) * amount);

const preload = async () => {
  try {
    handPose = await ml5.handPose();
    console.log("HandPose is geladen");
  } catch (error) {
    console.error("HandPose laadt niet:", error);
    isModelFailed = true;
  }

  $startButton.disabled = false;
  $startButton.textContent = "Start drawing";
  isModelReady = true;
  setState(STATE_READY);
  tryStart();
};

const setup = async () => {
  $startButton.disabled = true;
  $startButton.textContent = "Drawing...";

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 }
    });
    $webcam.srcObject = stream;
    await $webcam.play();
    gsap.to($camera, { autoAlpha: 1, duration: 0.6 });

    $webcam.width = $webcam.videoWidth;
    $webcam.height = $webcam.videoHeight;
    $points.width = $webcam.videoWidth;
    $points.height = $webcam.videoHeight;

    setState(STATE_WAITING);
    handPose.detectStart($webcam, gotHands);
  } catch (error) {
    console.error("Webcam werkt niet:", error);
    startMouseMode();
  }
};

const gotHands = (results) => {
  hands = results;
  followFinger();
  checkPinch();
  checkFist();
  drawHand();

  if (isFist) {
    setState(STATE_CLEARING);
    clearDrawing();
  } else if (isPinching) {
    setState(STATE_DRAWING);
  } else {
    setState(STATE_WAITING);
  }
};

const drawHand = () => {
  const ctx = $points.getContext("2d");
  ctx.clearRect(0, 0, $points.width, $points.height);

  if (hands.length === 0) {
    return;
  }

  hands[0].keypoints.forEach((point) => {
    let color = "white";
    let size = 4;

    if (point.name === "index_finger_tip" || point.name === "thumb_tip") {
      color = "red";
      size = 8;
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
    ctx.fill();
  });
};

const stopCamera = () => {
  if (handPose) {
    handPose.detectStop();
  }
  if ($webcam.srcObject) {
    $webcam.srcObject.getTracks().forEach((track) => track.stop());
  }
  isMouseMode = false;
  isPinching = false;
  stopLine();
};

const checkPinch = () => {
  if (hands.length === 0) {
    isPinching = false;
  } else {
    const hand = hands[0];
    const thumb = getHandPoint(hand, "thumb_tip");
    const index = getHandPoint(hand, "index_finger_tip");
    isPinching = getDistance(thumb, index) < getHandSize(hand) * PINCH_LIMIT;
  }
  $finger.classList.toggle("is-drawing", isPinching);
};

const checkFist = () => {
  if (hands.length === 0) {
    isFist = false;
    return;
  }

  const hand = hands[0];
  const wrist = getHandPoint(hand, "wrist");
  const middleTip = getHandPoint(hand, "middle_finger_tip");
  isFist = getDistance(wrist, middleTip) / getHandSize(hand) < FIST_LIMIT;
};

const followFinger = () => {
  if (hands.length === 0) {
    return;
  }

  const tip = getHandPoint(hands[0], "index_finger_tip");
  const position = toSvg(tip);

  gsap.to(pen, {
    x: position.x,
    y: position.y,
    duration: 0.15,
    overwrite: true
  });
};

const moveFinger = () => {
  $finger.setAttribute("cx", pen.x);
  $finger.setAttribute("cy", pen.y);
};

const startLine = () => {
  points = [];
  $currentLine = document.createElementNS(SVG_NS, "polyline");
  $currentLine.classList.add("own-line");
  $myFlower.appendChild($currentLine);
};

const stopLine = () => {
  $currentLine = null;
};

const drawWithFinger = () => {
  if (!isPinching || isColored) {
    stopLine();
    return;
  }

  if ($currentLine === null) {
    startLine();
  }

  points.push(pen.x + "," + pen.y);
  $currentLine.setAttribute("points", points.join(" "));

  drawnPoints++;
  setRing(drawnPoints / POINTS_GOAL);
};

const clearDrawing = () => {
  $section.querySelectorAll(".own-line").forEach(($line) => $line.remove());
  stopLine();

  if (!isDone) {
    drawnPoints = 0;
    setRing(0);
  }
};

const draw = () => {
  moveFinger();
  drawWithFinger();
};

const startMouseMode = () => {
  if (isMouseMode) {
    return;
  }
  isMouseMode = true;
  $section.classList.add("is-mouse");
  $startButton.disabled = true;
  $startButton.textContent = "Drawing...";
  $help.textContent = "Click and drag to draw · press C to start over";
  setState(STATE_WAITING);
  gsap.to($camera, { autoAlpha: 0, duration: 0.4 });
  gsap.to($altPanel, { autoAlpha: 1, duration: 0.6 });
  gsap.fromTo($altPanel, { y: 20 }, { y: 0, duration: 0.6, ease: "power3.out" });
};

const handlePointerDown = (event) => {
  if (!isMouseMode || isColored) {
    return;
  }
  $svg.setPointerCapture(event.pointerId);
  stopLine();
  const point = clientToSvg(event);
  gsap.killTweensOf(pen);
  gsap.set(pen, { x: point.x, y: point.y });
  isPinching = true;
  $finger.classList.add("is-drawing");
  setState(STATE_DRAWING);
};

const handlePointerMove = (event) => {
  if (!isMouseMode) {
    return;
  }
  const point = clientToSvg(event);
  gsap.to(pen, { x: point.x, y: point.y, duration: 0.08, overwrite: true });
};

const liftPen = () => {
  if (!isMouseMode) {
    return;
  }
  isPinching = false;
  $finger.classList.remove("is-drawing");
  setState(STATE_WAITING);
};

const handleKeyDown = (event) => {
  if (isMouseMode && (event.key === "c" || event.key === "C")) {
    clearDrawing();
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
  begin();
};

const begin = () => {
  isStarted = true;
  closeGuide();
  if (isModelFailed) {
    startMouseMode();
  } else {
    setup();
  }
};

const setRing = (value) => {
  gsap.to(ring, {
    progress: gsap.utils.clamp(0, 1, value),
    duration: 0.4,
    overwrite: true,
    onUpdate: updateRing
  });

  if (value >= 1 && !isDone) {
    finishDrawing();
  }
};

const updateRing = () => {
  $progressRing.style.strokeDashoffset = 1 - ring.progress;
  $progressDot.setAttribute("cx", LINE_START + ring.progress * LINE_LENGTH);
};

const finishDrawing = () => {
  isDone = true;
  $section.classList.add("is-done");
  gsap.fromTo($progressDot, { attr: { r: 12 } }, { attr: { r: 5 }, duration: 1.2, ease: "elastic.out(1, 0.4)" });
  gsap.delayedCall(1.6, () => {
    if (!isColored) {
      colorIn();
    }
  });
};

const finishMoment = () => {
  isFinished = true;
  setScrollLimit(null);
  stopCamera();
  gsap.set($keep, { autoAlpha: 1 });
  gsap.from($keep, { autoAlpha: 0, y: 20, duration: 1.2, ease: "power3.out", delay: 0.8 });
  gsap.fromTo($keep.querySelector(".scroll-line"),
    { scaleY: 0, transformOrigin: "50% 0%" },
    { scaleY: 1, duration: 1.4, ease: "power2.inOut", repeat: -1, repeatDelay: 0.4, delay: 1.4 }
  );
};

const backgroundColor = (x, y) => {
  if (x > 1000 && y < 930) return ["#f39aa6", "curtain"];
  if (y > 940 && x > 560) return ["#b291dd", "blanket"];
  if (y > 1100) return ["#2b3f86", ""];
  return ["#f6b48a", "dots"];
};

const grain = (x, y) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return (n - Math.floor(n)) * 12 - 6;
};
const addDetail = (color, detail, x, y, box) => {
  const u = (x - box[0]) / Math.max(1, box[2] - box[0]);
  const v = (y - box[1]) / Math.max(1, box[3] - box[1]);
  let result = color;
  if (detail === "sky") {
    result = mixColor(color, hex("#e9f0fc"), v * 0.8);
  } else if (detail === "cloud") {
    result = v > 0.55 ? mixColor(color, hex("#e4dcf5"), Math.min(1, (v - 0.55) * 2.2)) : color;
  } else if (detail === "curtain") {

    if (x % 38 < 5) result = mixColor(color, CREAM, 0.4);
  } else if (detail === "dots") {

    const row = Math.floor(y / 30);
    const dx = ((x + (row % 2) * 15) % 30) - 15;
    const dy = (y % 30) - 15;
    if (dx * dx + dy * dy < 20) result = mixColor(color, CREAM, 0.6);
  } else if (detail === "vase") {

    if ((v > 0.47 && v < 0.53) || (v > 0.58 && v < 0.61)) result = hex("#4a78c8");
    const hx = (u - 0.3) / 0.09, hy = (v - 0.42) / 0.2;
    if (hx * hx + hy * hy < 1) result = mixColor(result, WHITE, 0.4);
    if (u > 0.72) result = mixColor(result, INK, (u - 0.72) * 0.45);
  } else if (detail === "cup") {

    const dx = (x % 34) - 17, dy = (y % 34) - 17;
    if (dx * dx + dy * dy < 22 && v > 0.15) result = hex("#f39aa6");
    if (u > 0.08 && u < 0.18 && v > 0.25 && v < 0.75) result = mixColor(result, WHITE, 0.5);
    if (u > 0.75) result = mixColor(result, INK, (u - 0.75) * 0.35);
  } else if (detail === "table") {
    result = mixColor(color, hex("#f6b48a"), Math.max(0, 0.35 - v * 0.6));
  } else if (detail === "blanket") {

    if (x % 64 < 7 || y % 64 < 7) result = mixColor(color, hex("#f39aa6"), 0.75);
    else if (x % 64 > 30 && x % 64 < 33) result = mixColor(color, CREAM, 0.45);
  }

  const shade = 1.03 - v * 0.1;
  const noise = grain(x, y);
  return result.map((value) => Math.max(0, Math.min(255, value * shade + noise)));
};

const paintIllustration = async () => {
  const image = new Image();
  image.src = $artLine.getAttribute("href");
  await image.decode();
  const size = ILLU_SIZE;
  const $canvas = document.createElement("canvas");
  $canvas.width = $canvas.height = size;
  const context = $canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, size, size);
  context.drawImage(image, 0, 0, size, size);
  const pixels = context.getImageData(0, 0, size, size);
  const data = pixels.data;
  const total = size * size;

  const region = new Int32Array(total);
  const stack = new Int32Array(total);
  const colorOf = new Array(total);
  const paint = [];
  let regionCount = 0;
  for (let start = 0; start < total; start++) {
    if (data[start * 4] < 140 || region[start]) continue;
    regionCount++;
    let top = 0;
    stack[top++] = start;
    region[start] = regionCount;
    const members = [];
    let x0 = size, y0 = size, x1 = 0, y1 = 0;
    while (top) {
      const p = stack[--top];
      members.push(p);
      const x = p % size, y = (p / size) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && !region[p - 1] && data[(p - 1) * 4] >= 140) { region[p - 1] = regionCount; stack[top++] = p - 1; }
      if (x < size - 1 && !region[p + 1] && data[(p + 1) * 4] >= 140) { region[p + 1] = regionCount; stack[top++] = p + 1; }
      if (y > 0 && !region[p - size] && data[(p - size) * 4] >= 140) { region[p - size] = regionCount; stack[top++] = p - size; }
      if (y < size - 1 && !region[p + size] && data[(p + size) * 4] >= 140) { region[p + size] = regionCount; stack[top++] = p + size; }
    }

    let color = null;
    let detail = "";
    const box = [x0, y0, x1, y1];
    if (members.length > 400) {
      if (x0 < 4 && y0 < 4 && x1 > size - 5 && y1 > size - 5) {
        color = "rand";
      } else {
        const match = ILLU_COLORS.find(([b]) => Math.abs(b[0] - x0) < 14 && Math.abs(b[1] - y0) < 14 && Math.abs(b[2] - x1) < 14 && Math.abs(b[3] - y1) < 14);
        if (match) {
          color = match[1];
          detail = match[2] || "";
        }
      }
    }
    members.forEach((p) => {
      const x = p % size, y = (p / size) | 0;
      if (color === "rand") {
        const [part, partDetail] = backgroundColor(x, y);
        colorOf[p] = addDetail(hex(part), partDetail, x, y, [0, 0, size, size]);
      } else if (color) {
        colorOf[p] = addDetail(hex(color), detail, x, y, box);
      } else paint.push(p);
    });
  }

  let todo = paint;
  for (let round = 0; round < 60 && todo.length; round++) {
    const next = [];
    const found = [];
    todo.forEach((p) => {
      const x = p % size;
      const neighbour = [x > 0 ? p - 1 : -1, x < size - 1 ? p + 1 : -1, p - size, p + size].find((q) => q >= 0 && q < total && colorOf[q]);
      if (neighbour !== undefined) found.push([p, colorOf[neighbour]]);
      else next.push(p);
    });
    found.forEach(([p, color]) => (colorOf[p] = color));

    if (!found.length) {
      next.forEach((p) => (colorOf[p] = hex("#f6b48a")));
      break;
    }
    todo = next;
  }

  for (let p = 0; p < total; p++) {
    const light = data[p * 4] / 255;
    const color = colorOf[p] || INK;
    for (let c = 0; c < 3; c++) {
      data[p * 4 + c] = Math.round(color[c] * light + INK[c] * (1 - light));
    }
    data[p * 4 + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  $artColor.setAttribute("href", $canvas.toDataURL("image/png"));
};

const makePaintDabs = () => {
  const dabs = [];
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 7; column++) {
      const $dab = document.createElementNS(SVG_NS, "circle");
      $dab.setAttribute("cx", 40 + column * 100 + gsap.utils.random(-30, 30));
      $dab.setAttribute("cy", 30 + row * 95 + gsap.utils.random(-25, 25));
      $dab.setAttribute("r", 0);
      $dab.setAttribute("fill", "#fff");
      $paintDabs.appendChild($dab);
      dabs.push($dab);
    }
  }

  const distance = ($dab) => Math.hypot($dab.getAttribute("cx") - 343, $dab.getAttribute("cy") - 260);
  return dabs.sort((first, second) => distance(first) - distance(second));
};

const colorIn = () => {
  isColored = true;
  stopCamera();
  gsap.to([$camera, $altPanel, $finger, $progressRing, $progressDot, $progressTrack], { autoAlpha: 0, duration: 0.5 });

  const ownLines = [...$myFlower.querySelectorAll(".own-line")];
  const dabs = makePaintDabs();

  const box = $myFlower.getBBox();
  const scale = box.width > 0 ? Math.min(190 / box.width, 185 / box.height, 1.6) : 1;
  const moveX = VASE.x - (box.x + box.width / 2) * scale;
  const moveY = VASE.y - (box.y + box.height) * scale;
  gsap.set($myFlower, { attr: { transform: "translate(0 0) scale(1)" } });

  $flowerInk.setAttribute("gradientUnits", "userSpaceOnUse");
  $flowerInk.setAttribute("x1", 0);
  $flowerInk.setAttribute("x2", 0);
  $flowerInk.setAttribute("y1", box.y);
  $flowerInk.setAttribute("y2", box.y + box.height);

  const state = Flip.getState($svg);
  $section.classList.add("is-full");
  $svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  Flip.from(state, { duration: 1.4, ease: "power3.inOut" });

  const timeline = gsap.timeline({
    onComplete: () => {
      $section.classList.add("is-colored");
      gsap.from($colored, { autoAlpha: 0, y: 20, duration: 1, ease: "power3.out" });
      finishMoment();
    }
  });

  timeline.to($myFlower, {
    attr: { transform: `translate(${moveX} ${moveY}) scale(${scale})` },
    duration: 1.4,
    ease: "power3.inOut"
  }, 0.2);

  timeline.set($coloring, { autoAlpha: 1 }, 1.3);
  timeline.to($revealDot, { attr: { r: 560 }, duration: 1.8, ease: "power2.inOut" }, 1.3);

  timeline.to(dabs, {
    attr: { r: () => gsap.utils.random(80, 110) },
    duration: 1.1,
    stagger: 0.07,
    ease: "power2.out"
  }, 2.8);

  timeline.to(ownLines, { stroke: "#1d1630", strokeWidth: 3.4 / scale, duration: 0.8, stagger: 0.03 }, ">-0.8");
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

  timeline.fromTo($stage,
    { clipPath: "inset(12% 14% 12% 14% round 28px)" },
    { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1, ease: "power2.inOut" }
  );

  typeInto(timeline, $title, ">", 0.05);
  timeline.from($svg, { autoAlpha: 0, y: 30, scale: 0.96, duration: 1 });
  timeline.from($help, { autoAlpha: 0, y: 16, duration: 0.6 });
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

  const nudge = gsap.timeline({ paused: true });
  nudge.to($startButton, { scale: 1.08, duration: 0.15, ease: "power2.out" });
  nudge.to($startButton, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" });

  ScrollTrigger.create({
    trigger: $section,
    start: "top bottom",
    onEnter: () => {
      if (isFinished) {
        return;
      }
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
    }
  });
};

export const startDrawing = () => {

  paintIllustration().catch((error) => console.warn("illustratie inkleuren lukte niet", error));

  $section.dataset.state = currentState;
  gsap.set($camera, { autoAlpha: 0 });
  updateRing();

  $startButton.addEventListener("click", openGuide);
  $guideStart.addEventListener("click", handleGuideStart);
  $svg.addEventListener("pointerdown", handlePointerDown);
  $svg.addEventListener("pointermove", handlePointerMove);
  $svg.addEventListener("pointerup", liftPen);
  $svg.addEventListener("pointercancel", liftPen);
  window.addEventListener("keydown", handleKeyDown);

  setupScroll();
  preload();
  gsap.ticker.add(draw);
};
