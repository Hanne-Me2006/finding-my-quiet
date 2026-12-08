export const buildObject = ($object, frame, timeline) => {
  const $book = $object.querySelector(".mini-book");

  timeline.to(frame, { autoAlpha: 0, duration: 1, ease: "power1.inOut" }, "side+=1.1");
  timeline.fromTo($object,
    { autoAlpha: 0, y: 40, scale: 0.92 },
    { autoAlpha: 1, y: 0, scale: 1, duration: 1.2, ease: "power3.out" },
    "side+=1"
  );

  timeline.fromTo($book,
    { rotationY: -38, rotationX: 10, rotationZ: -3 },
    { rotationY: -12, rotationX: 2, rotationZ: 1, duration: 3.4, ease: "none" },
    "side+=1"
  );
};
