(function () {
  const OPEN_DURATION_MS = 1740;
  const CARD_SETTLE_MS = 260;
  const TITLE_DROP_MS = 720;
  const PHOTO_ENTRY_MS = 620;

  function createGiftReveal(scene, card, status, typewriter, onComplete) {
    let timers = [];
    let reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function clearTimers() {
      timers.forEach(window.clearTimeout);
      timers = [];
    }

    function showCardImmediately() {
      clearTimers();
      scene.dataset.state = "open";
      card.dataset.visible = "true";
      card.dataset.revealStage = "read";
      card.setAttribute("aria-hidden", "false");
      typewriter.finish();
      status.textContent = "La carte est révélée.";
      onComplete();
    }

    function revealCard() {
      card.dataset.visible = "true";
      card.dataset.revealStage = "card";
      card.setAttribute("aria-hidden", "false");
      status.textContent = "La carte apparaît.";

      timers.push(window.setTimeout(() => {
        card.dataset.revealStage = "title";
        status.textContent = "Le titre prend sa place.";
      }, CARD_SETTLE_MS));

      timers.push(window.setTimeout(() => {
        card.dataset.revealStage = "details";
        status.textContent = "La photo et les détails trouvent leur place.";
      }, CARD_SETTLE_MS + TITLE_DROP_MS));

      timers.push(window.setTimeout(() => {
        card.dataset.revealStage = "message";
        status.textContent = "Le message apparaît.";
        typewriter.start(() => {
          card.dataset.revealStage = "read";
          status.textContent = "La carte est révélée.";
          onComplete();
        }, reduceMotion);
      }, CARD_SETTLE_MS + TITLE_DROP_MS + PHOTO_ENTRY_MS));
    }

    function open() {
      if (scene.dataset.state === "opening" || scene.dataset.state === "open") return;
      scene.dataset.state = "opening";
      status.textContent = "Le ruban se défait et le cadeau s’ouvre.";
      if (reduceMotion) {
        showCardImmediately();
        return;
      }
      timers.push(window.setTimeout(() => {
        scene.dataset.state = "open";
        revealCard();
      }, OPEN_DURATION_MS));
    }

    function reset() {
      clearTimers();
      scene.dataset.state = "tied";
      card.dataset.visible = "false";
      card.dataset.revealStage = "card";
      card.setAttribute("aria-hidden", "true");
      typewriter.reset();
      status.textContent = "Le cadeau est prêt à être ouvert.";
    }

    function disableMotion() {
      reduceMotion = true;
      if (scene.dataset.state === "opening" || card.dataset.visible === "true") {
        showCardImmediately();
      }
    }

    reset();

    return {
      open,
      reset,
      disableMotion,
      duration: OPEN_DURATION_MS + CARD_SETTLE_MS + TITLE_DROP_MS + PHOTO_ENTRY_MS + typewriter.duration,
    };
  }

  window.DigiCartGiftReveal = { create: createGiftReveal };
})();
