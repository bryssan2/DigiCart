(function () {
  const UNFOLD_DURATION_MS = 1750;

  function createMagicalCardReveal(scene, cover, card, status, prompt, replayButton, onComplete) {
    let timer;
    let reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function clearTimer() {
      window.clearTimeout(timer);
      timer = undefined;
    }

    function showCardImmediately() {
      clearTimer();
      scene.dataset.motion = "off";
      scene.dataset.state = "open";
      cover.hidden = true;
      cover.setAttribute("aria-expanded", "true");
      card.hidden = false;
      card.setAttribute("aria-hidden", "false");
      replayButton.hidden = false;
      prompt.textContent = "Ta carte est là.";
      status.textContent = "La carte est révélée.";
      onComplete();
    }

    function open() {
      if (scene.dataset.state !== "closed") return;
      scene.dataset.motion = reduceMotion ? "off" : "on";
      card.hidden = false;
      card.setAttribute("aria-hidden", "false");
      scene.dataset.state = "opening";
      cover.setAttribute("aria-expanded", "true");
      prompt.textContent = "La carte se déplie…";
      status.textContent = "Les volets de la carte se déplient.";

      if (reduceMotion) {
        showCardImmediately();
        return;
      }

      timer = window.setTimeout(() => {
        clearTimer();
        scene.dataset.state = "open";
        cover.hidden = true;
        replayButton.hidden = false;
        prompt.textContent = "Ta carte est là.";
        status.textContent = "La carte est révélée.";
        onComplete();
      }, UNFOLD_DURATION_MS);
    }

    function skip() {
      showCardImmediately();
    }

    function reset() {
      clearTimer();
      scene.dataset.motion = reduceMotion ? "off" : "on";
      scene.dataset.state = "closed";
      cover.hidden = false;
      cover.setAttribute("aria-expanded", "false");
      card.hidden = false;
      card.setAttribute("aria-hidden", "true");
      replayButton.hidden = true;
      prompt.textContent = "Touche la carte pour la déplier";
      status.textContent = "La carte est prête à être ouverte.";
    }

    function disableMotion() {
      reduceMotion = true;
      if (scene.dataset.state === "opening") {
        showCardImmediately();
      }
    }

    cover.addEventListener("click", open);
    replayButton.addEventListener("click", () => {
      reset();
      cover.focus();
    });

    reset();

    return {
      open,
      skip,
      reset,
      disableMotion,
      duration: UNFOLD_DURATION_MS,
    };
  }

  window.DigiCartMagicalCardReveal = { create: createMagicalCardReveal };
})();
