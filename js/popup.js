const $popup = document.querySelector(".popup");
const $popupText = $popup.querySelector(".popup-text");
const $popupClose = $popup.querySelector(".popup-close");

export const showPopup = (message) => {
  $popupText.textContent = message;
  gsap.fromTo($popup,
    { autoAlpha: 0, y: 20 },
    { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" }
  );
};

const hidePopup = () => {
  gsap.to($popup, { autoAlpha: 0, y: 20, duration: 0.4 });
};

$popupClose.addEventListener("click", hidePopup);
