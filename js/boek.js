import { maskWords, setScrollLimit } from "./sfeer.js";

const $section = document.querySelector(".books");
const $book = $section.querySelector(".book");
const $cover = $section.querySelector(".book-cover");
const $flutter = $section.querySelector(".book-flutter");
const $leftPage = $section.querySelector(".page-left");
const $back = $section.querySelector(".book-back");
const $leaf = $section.querySelector(".book-leaf");
const $title = $section.querySelector(".moment-title");
const $lines = $section.querySelectorAll(".line");

const $side = $section.querySelector(".book-side");
const $stepWorries = $side.querySelector(".step-worries");
const $stepRead = $side.querySelector(".step-read");
const $why = $side.querySelector(".book-why");
const $whyLoud = $why.querySelector(".why-loud");
const $quietWords = $why.querySelectorAll(".why-quiet span");
const $whyText = $why.querySelector(".book-why-text");

const FLUTTER_PAGES = 7;

const scramble = ($line, index) => {
  const calm = index >= 3;
  return {
    duration: calm ? 1.6 : 1.1,
    ease: "none",
    scrambleText: {
      text: $line.dataset.story,
      chars: calm ? "lowerCase" : "upperCase",
      speed: calm ? 0.15 : 0.4,
      revealDelay: 0.3
    }
  };
};

const setupScroll = () => {
  const titleWords = maskWords($title);
  const loudWords = maskWords($whyLoud);
  const mm = gsap.matchMedia();

  mm.add("(min-width: 701px) and (prefers-reduced-motion: no-preference)", () => {

    const pages = [];
    for (let i = 0; i < FLUTTER_PAGES; i++) {
      const $page = document.createElement("div");
      $page.className = "flutter-page";
      $flutter.appendChild($page);
      pages.push($page);
    }

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: $section,
        start: "top top",
        end: "+=9000",
        pin: true,
        scrub: 1
      }
    });

    timeline.from(titleWords, { yPercent: 115, duration: 1, stagger: 0.06, ease: "power3.out" }, 0);

    timeline.set($leftPage, { autoAlpha: 0 }, 0);
    timeline.set($lines, { autoAlpha: 0 }, 0);
    timeline.fromTo($book,
      { y: () => window.innerHeight * 0.7, xPercent: -25, rotationX: 55, rotationZ: -12, scale: 0.75 },
      { y: 0, rotationX: 22, rotationZ: -4, scale: 0.88, duration: 1.6, ease: "power3.out" },
      0.2
    );

    timeline.to($cover, { rotationY: -180, duration: 1.4, ease: "power2.inOut" }, 1.9);
    timeline.to($book, { xPercent: 0, duration: 1.4, ease: "power2.inOut" }, 1.9);
    timeline.set($leftPage, { autoAlpha: 1 }, 2.6);

    pages.forEach(($page, index) => {
      const start = 2.3 + index * 0.14 + index * index * 0.012;
      timeline.fromTo($page,
        { rotationY: 0, autoAlpha: 1 },
        { rotationY: -180, duration: 0.8, ease: "power1.inOut" },
        start
      );
      timeline.to($page, { autoAlpha: 0, duration: 0.15 }, start + 0.7);
    });
    timeline.to($cover, { autoAlpha: 0, duration: 0.3 }, 3.3);

    timeline.to(titleWords, { yPercent: -115, duration: 0.8, stagger: 0.03, ease: "power2.in" }, 3.6);
    timeline.to($book, {
      x: () => -window.innerWidth * 0.18,
      y: () => -$title.offsetHeight / 2 - 20,
      rotationX: 0,
      rotationY: 9,
      rotationZ: 0,
      scale: 1.1,
      duration: 1.6,
      ease: "power2.inOut"
    }, 3.7);
    timeline.to($lines, { autoAlpha: 1, duration: 0.5, stagger: 0.1 }, 4.8);

    timeline.fromTo($side, { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: 1, ease: "power3.out" }, 5);

    let isGated = false;

    const releaseScroll = () => {
      if (isGated) {
        isGated = false;
        setScrollLimit(null);
      }
    };

    const reading = gsap.timeline({ paused: true, onComplete: releaseScroll });
    reading.to($stepWorries, { autoAlpha: 0, y: -16, duration: 0.4, ease: "power2.in" }, 0.6);
    reading.fromTo($stepRead, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" }, 0.95);
    $lines.forEach(($line, index) => {
      reading.to($line, scramble($line, index), 1.4 + index * 1.15);
    });
    const readEnd = 1.4 + $lines.length * 1.15 + 0.8;

    reading.to($stepRead, { autoAlpha: 0, y: -16, duration: 0.5, ease: "power2.in" }, readEnd);
    reading.set($why, { autoAlpha: 1 }, readEnd + 0.5);
    reading.from(loudWords, { yPercent: 115, duration: 1, stagger: 0.06, ease: "power3.out" }, readEnd + 0.5);
    reading.from($quietWords, { autoAlpha: 0, y: 14, filter: "blur(6px)", duration: 1.2, stagger: 0.4, ease: "power2.out" }, readEnd + 1.3);
    reading.from($whyText, { autoAlpha: 0, y: 16, duration: 0.9, ease: "power2.out" }, readEnd + 2.6);
    reading.to({}, { duration: 1 });

    const startRead = 6.2;
    const close = startRead + 5;

    const scrollAt = (time) => {
      const trigger = timeline.scrollTrigger;
      return trigger.start + (trigger.end - trigger.start) * (time / timeline.duration());
    };
    timeline.call(() => {
      if (timeline.scrollTrigger.direction > 0) {
        reading.play();
        if (reading.progress() < 1) {
          isGated = true;
          setScrollLimit(() => scrollAt(close - 0.3));
        }
      } else {
        reading.reverse();
        releaseScroll();
      }
    }, null, startRead);
    timeline.to({}, { duration: close - startRead }, startRead);

    timeline.to($side, { autoAlpha: 0, y: -30, filter: "blur(8px)", duration: 0.8, ease: "power2.in" }, close);

    timeline.to($book, {
      x: 0,
      y: () => -$title.offsetHeight / 2 - 20,
      rotationX: 22,
      rotationY: 0,
      rotationZ: -4,
      scale: 0.95,
      duration: 1.4,
      ease: "power2.inOut"
    }, close + 0.9);

    const flipBack = close + 2.3;
    pages.forEach(($page, index) => {
      const start = flipBack + index * 0.1 + index * index * 0.008;
      timeline.fromTo($page,
        { rotationY: 0, autoAlpha: 1 },
        { rotationY: -180, duration: 0.7, ease: "power1.inOut", immediateRender: false },
        start
      );
      timeline.to($page, { autoAlpha: 0, duration: 0.15 }, start + 0.6);
    });

    const leafClose = flipBack + 1.1;
    timeline.to($leaf, { rotationY: -180, duration: 1.6, ease: "power2.inOut" }, leafClose);
    timeline.to($book, { xPercent: 25, rotationZ: -3, duration: 1.6, ease: "power2.inOut" }, leafClose);
    timeline.from($back.children, { autoAlpha: 0, y: 12, duration: 0.6, stagger: 0.15, ease: "power2.out" }, leafClose + 1.3);
    timeline.to($book, { rotationX: 10, duration: 1.2, ease: "power1.inOut" }, leafClose + 1.6);
    timeline.to({}, { duration: 1 }, leafClose + 2.6);

    timeline.to($book, { y: () => window.innerHeight * 0.15, rotationX: 30, scale: 0.75, autoAlpha: 0, duration: 1.2, ease: "power2.in" }, leafClose + 3.4);

    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => {
      pages.forEach(($page) => $page.remove());
    };
  });

  mm.add("(max-width: 700px), (prefers-reduced-motion: reduce)", () => {
    gsap.set($side, { autoAlpha: 1 });
    gsap.from([$book, $side], {
      autoAlpha: 0,
      y: 30,
      duration: 0.8,
      stagger: 0.2,
      scrollTrigger: { trigger: $book, start: "top 70%" }
    });
    const reading = gsap.timeline({ scrollTrigger: { trigger: $book, start: "top 40%" } });
    $lines.forEach(($line, index) => {
      reading.to($line, scramble($line, index), index * 1.3);
    });
    reading.to($stepWorries, { autoAlpha: 0, duration: 0.4 });
    reading.set($why, { autoAlpha: 1 });
    reading.from($why, { autoAlpha: 0, y: 20, duration: 0.8 });
  });
};

export const startBook = () => {
  setupScroll();
};
