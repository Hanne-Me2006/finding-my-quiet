import { maskWords } from "./sfeer.js";

const showSmall = (timeline, $spread, position) => {
  const $small = $spread.querySelector(".spread-small");
  if ($small) {
    timeline.from($small, { autoAlpha: 0, y: 16, duration: 0.8, ease: "power2.out" }, position);
  }
};

const quote = ($spread, timeline) => {
  const $aside = $spread.querySelector(".aside");
  const $strike = $aside.querySelector("del");
  const $fix = $aside.querySelector(".fix");
  const words = maskWords($aside).filter((word) => word !== $fix);

  timeline.from(words, { yPercent: 115, duration: 1, stagger: 0.06, ease: "power3.out" }, "spread");
  timeline.fromTo($strike, { backgroundSize: "0% 3px" }, { backgroundSize: "100% 3px", duration: 0.6, ease: "power2.inOut" }, "spread+=1.4");
  timeline.from($fix, { yPercent: 115, duration: 0.9, ease: "power3.out" }, "spread+=1.9");
  showSmall(timeline, $spread, "spread+=2.6");
};

const erase = ($spread, timeline) => {
  const play = gsap.timeline({ paused: true });
  play.timeScale(1.6);
  timeline.call(() => {
    if (timeline.scrollTrigger.direction > 0) {
      play.play();
    } else {
      play.reverse();
    }
  }, null, "spread");
  timeline.to({}, { duration: 3.5 }, "spread");

  const $line = $spread.querySelector(".erase-line");
  const words = maskWords($line);
  const $almost = $line.querySelector(".erase-word");
  const $almostMask = $almost.parentElement;
  const $oldWord = $line.querySelector(".erase-old");
  const $newWord = $line.querySelector(".erase-new");

  play.from(words, { yPercent: 115, duration: 1, stagger: 0.08, ease: "power3.out" }, 0);
  gsap.set($newWord, { yPercent: 115 });

  play.to($almost, { autoAlpha: 0, filter: "blur(10px)", scale: 0.96, duration: 0.9, ease: "power1.in" }, 2);

  const almostWidth = () => `${$almost.offsetWidth / parseFloat(getComputedStyle($line).fontSize)}em`;
  play.fromTo($almostMask,
    { maxWidth: almostWidth },
    { maxWidth: "0em", marginRight: "-0.06em", paddingLeft: 0, paddingRight: 0, duration: 0.8, ease: "power3.inOut", immediateRender: false },
    2.8
  );

  play.to($oldWord, { yPercent: -115, duration: 0.7, ease: "power3.in" }, 3.3);
  play.to($newWord, { yPercent: 0, duration: 0.9, ease: "power3.out" }, 3.8);

  showSmall(play, $spread, 4.4);
};

const hand = ($spread, timeline) => {
  const $line = $spread.querySelector(".hand-line");
  const $parts = $line.querySelectorAll("span, del");
  let at = 0;

  $parts.forEach(($part) => {

    const duration = 0.12 + $part.textContent.length * 0.07;
    timeline.fromTo($part,
      { clipPath: "inset(-20% 100% -20% -10%)" },
      { clipPath: "inset(-20% -10% -20% -10%)", duration: duration, ease: "power1.inOut" },
      `spread+=${at}`
    );
    at += duration + 0.08;

    if ($part.tagName === "DEL") {
      timeline.fromTo($part, { backgroundSize: "0% 3px" }, { backgroundSize: "100% 3px", duration: 0.4, ease: "power2.inOut" }, `spread+=${at}`);
      at += 0.6;
    }
  });

  showSmall(timeline, $spread, `spread+=${at + 0.3}`);
};

const STYLES = { quote, erase, hand };

export const buildSpread = ($spread, timeline) => {
  const build = STYLES[$spread.dataset.style];
  if (!build) {
    return;
  }
  build($spread, timeline);
  timeline.to({}, { duration: 1.4 });
};
