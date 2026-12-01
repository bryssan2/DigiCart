(async function () {
  const params = new URLSearchParams(window.location.search);
  const publicToken = params.get("token");
  let fixtureKey = params.get("fixture") || "photo";
  let modelKey = params.get("model") || "pop-party";
  let revealMode = params.get("reveal") || "gift";
  const motionDisabled = params.get("motion") === "off";
  const creatorPreview = params.get("creatorPreview") === "1";
  const data = window.DigiCartRecipientFixtures;
  const warning = document.querySelector("[data-parameter-warning]");
  const root = document.querySelector("[data-recipient-root]");
  const loadStatus = document.querySelector("[data-recipient-status]");
  const intro = document.querySelector("[data-intro]");
  const giftStage = document.querySelector("[data-gift-stage]");
  const scene = document.querySelector("[data-gift-scene]");
  const cakeScene = document.querySelector("[data-cake-scene]");
  const magicalScene = document.querySelector("[data-magical-scene]");
  const card = document.querySelector("[data-card]");
  const status = document.querySelector("[data-live-status]");
  const soundToggle = document.querySelector("[data-sound-toggle]");
  const soundLabel = document.querySelector("[data-sound-label]");
  const replayButton = document.querySelector("[data-replay]");
  const blowButton = document.querySelector("[data-blow-button]");
  const micButton = document.querySelector("[data-mic-button]");
  const micStatus = document.querySelector("[data-mic-status]");
  const photo = document.querySelector("[data-photo]");
  const photoWrap = document.querySelector("[data-photo-wrap]");
  const magicalCover = document.querySelector("[data-magical-open]");
  const magicalCard = document.querySelector("[data-magical-card]");
  const magicalReplay = document.querySelector("[data-magical-replay]");
  const magicalMessage = document.querySelector("[data-magical-message]");
  const magicalPhoto = document.querySelector("[data-magical-photo]");
  const downloadStatus = document.querySelector("[data-download-status]");
  const downloadButtons = document.querySelectorAll("[data-download-card]");

  let fixture;
  let model;
  let fixtureExists = true;
  let modelExists = true;
  if (!publicToken && !creatorPreview
    && !params.has("fixture")
    && !params.has("model")
    && !params.has("reveal")) {
    loadStatus.textContent = "Ajoute le lien reçu pour ouvrir la carte.";
    return;
  }

  if (publicToken) {
    document.querySelector(".test-label").hidden = true;
    document.querySelector(".fixture-nav").hidden = true;
    document.querySelector(".reveal-nav").hidden = true;
    document.querySelector("[data-demo-note]").hidden = true;
    try {
      const cardData = await window.DigiCartSupabase.getCard(publicToken);
      fixture = {
        recipient: cardData.recipient,
        sender: cardData.sender,
        message: cardData.message,
        photo: cardData.photo,
      };
      modelKey = cardData.model;
      revealMode = cardData.reveal;
      fixtureKey = "public-card";
      model = data.models[modelKey];
      if (!model || !["gift", "cake", "magical-card"].includes(revealMode)) {
        throw new Error("Cette carte n’est pas disponible.");
      }
    } catch (error) {
      loadStatus.textContent = error.message || "Cette carte ne peut pas être ouverte pour le moment.";
      return;
    }
  } else {
    fixtureExists = Object.prototype.hasOwnProperty.call(data.fixtures, fixtureKey);
    modelExists = Object.prototype.hasOwnProperty.call(data.models, modelKey);
    fixture = creatorPreview
      ? { recipient: "", sender: "", message: "", photo: null }
      : fixtureExists
        ? data.fixtures[fixtureKey]
        : data.fixtures.photo;
    model = modelExists ? data.models[modelKey] : data.models["pop-party"];
  }
  const isMixtape = model.renderer === "retro-mixtape";
  downloadButtons.forEach((button) => {
    button.disabled = !publicToken;
    if (publicToken) button.removeAttribute("title");
  });

  if (creatorPreview) document.documentElement.classList.add("creator-preview-mode");

  document.querySelector("[data-sender-intro]").textContent = fixture.sender;
  document.querySelector("[data-sender-name]").textContent = fixture.sender;
  document.querySelector("[data-recipient-name]").textContent = fixture.recipient;
  document.querySelector("[data-reveal-recipient]").textContent = fixture.recipient
    ? `Pour toi, ${fixture.recipient}.`
    : "Pour toi.";
  document.querySelector("[data-message]").textContent = fixture.message;
  document.querySelector("[data-model-label]").textContent = `${model.name} / ${model.number}`;
  document.querySelector("[data-card-art]").style.setProperty("--model-accent", model.accent);
  document.querySelector("[data-card-art]").dataset.model = model.renderer || "generic";
  document.querySelector("[data-message]").dataset.renderer = model.renderer || "";
  document.querySelector("[data-magical-cover-recipient]").textContent = fixture.recipient;
  document.querySelector("[data-magical-recipient]").textContent = fixture.recipient;
  document.querySelector("[data-magical-sender]").textContent = fixture.sender;
  document.querySelector("[data-magical-message]").textContent = fixture.message;
  document.querySelector("[data-magical-message]").dataset.renderer = model.renderer || "";
  document.querySelector("[data-magical-model]").textContent = `${model.name} / ${model.number}`;
  magicalScene.style.setProperty("--model-accent", model.accent);
  magicalScene.dataset.model = model.renderer || "generic";
  magicalScene.classList.toggle("without-photo", !fixture.photo);

  if (fixture.photo) {
    photo.crossOrigin = "anonymous";
    magicalPhoto.crossOrigin = "anonymous";
    photo.src = fixture.photo;
    magicalPhoto.src = fixture.photo;
    magicalPhoto.alt = `Photo de ${fixture.recipient}`;
    magicalPhoto.hidden = false;
  } else {
    photoWrap.hidden = true;
    document.querySelector("[data-card-art]").classList.add("without-photo");
    magicalPhoto.hidden = true;
    if (creatorPreview) {
      photo.removeAttribute("src");
      magicalPhoto.removeAttribute("src");
    }
  }

  soundToggle.addEventListener("change", () => {
    soundLabel.textContent = soundToggle.checked ? "Couper le son" : "Activer le son";
  });

  document.querySelectorAll("[data-fixture-link]").forEach((link) => {
    const next = new URLSearchParams(window.location.search);
    next.set("fixture", link.dataset.fixtureLink);
    next.set("model", modelKey);
    next.set("reveal", revealMode);
    link.href = `${window.location.pathname}?${next.toString()}`;
    if (link.dataset.fixtureLink === fixtureKey) {
      link.setAttribute("aria-current", "page");
    }
  });

  document.querySelectorAll("[data-reveal-link]").forEach((link) => {
    const next = new URLSearchParams(window.location.search);
    next.set("fixture", fixtureKey);
    next.set("model", modelKey);
    next.set("reveal", link.dataset.revealLink);
    link.href = `${window.location.pathname}?${next.toString()}`;
    if (link.dataset.revealLink === revealMode) {
      link.setAttribute("aria-current", "page");
    }
  });

  root.dataset.model = modelKey;
  root.dataset.revealMode = revealMode;
  scene.hidden = revealMode !== "gift";
  cakeScene.hidden = revealMode !== "cake";
  magicalScene.hidden = revealMode !== "magical-card";
  document.querySelector("[data-gift-prompt]").hidden = revealMode !== "gift";
  document.documentElement.classList.add("js-enabled");
  root.hidden = false;
  loadStatus.hidden = true;

  const parameterIssues = [];
  if (!fixtureExists) parameterIssues.push(`jeu de test « ${fixtureKey} » inconnu (jeu photo affiché)`);
  if (!modelExists) parameterIssues.push(`modèle « ${modelKey} » inconnu (POP PARTY affiché)`);
  if (modelExists && !model.renderer) {
    parameterIssues.push(`rendu de « ${model.name} » en préparation (composition de démonstration générique affichée)`);
  }
  if (revealMode !== "gift" && revealMode !== "cake" && revealMode !== "magical-card") {
    parameterIssues.push(`révélation « ${revealMode} » non câblée (Gift Box affiché)`);
  }
  if (parameterIssues.length) {
    warning.textContent = `Paramètres de test : ${parameterIssues.join(" ; ")}.`;
    warning.hidden = false;
  }

  const ribbonButton = document.querySelector("[data-pull-ribbon]");
  const typewriter = window.DigiCartTypewriter.create(document.querySelector("[data-message]"));
  const magicalTypewriter = isMixtape
    ? window.DigiCartTypewriter.create(magicalMessage)
    : null;

  function applyCreatorPreview(payload) {
    if (
      !payload
      || payload.type !== "digicart-creation-preview"
      || payload.model !== modelKey
      || typeof payload.recipient !== "string"
      || typeof payload.sender !== "string"
      || typeof payload.message !== "string"
      || (payload.photo !== null && (
        typeof payload.photo !== "string"
        || !/^data:image\/jpeg;base64,/.test(payload.photo)
        || payload.photo.length > 1500000
      ))
    ) return;

    document.querySelector("[data-sender-intro]").textContent = payload.sender;
    document.querySelector("[data-sender-name]").textContent = payload.sender;
    document.querySelector("[data-recipient-name]").textContent = payload.recipient;
    document.querySelector("[data-reveal-recipient]").textContent =
      payload.recipient ? `Pour toi, ${payload.recipient}.` : "Pour toi.";
    document.querySelector("[data-message]").dataset.renderer = model.renderer || "";
    document.querySelector("[data-magical-cover-recipient]").textContent = payload.recipient;
    document.querySelector("[data-magical-recipient]").textContent = payload.recipient;
    document.querySelector("[data-magical-sender]").textContent = payload.sender;
    document.querySelector("[data-magical-message]").dataset.renderer = model.renderer || "";
    typewriter.update(payload.message);
    typewriter.finish();
    if (magicalTypewriter) {
      magicalTypewriter.update(payload.message);
      magicalTypewriter.finish();
    } else {
      magicalMessage.textContent = payload.message;
    }

    const hasPhoto = Boolean(payload.photo);
    document.querySelector("[data-card-art]").classList.toggle("without-photo", !hasPhoto);
    magicalScene.classList.toggle("without-photo", !hasPhoto);
    photoWrap.hidden = !hasPhoto;
    magicalPhoto.hidden = !hasPhoto;
    if (hasPhoto) {
      photo.src = payload.photo;
      photo.alt = `Photo pour ${payload.recipient || "la carte"}`;
      magicalPhoto.src = payload.photo;
      magicalPhoto.alt = payload.recipient ? `Photo de ${payload.recipient}` : "Photo ajoutée à la carte";
    } else {
      photo.removeAttribute("src");
      magicalPhoto.removeAttribute("src");
    }
  }

  if (creatorPreview) {
    window.addEventListener("message", (event) => {
      const localFileOrigin = window.location.protocol === "file:" && event.origin === "null";
      if (event.source !== window.parent || (!localFileOrigin && event.origin !== window.location.origin)) return;
      applyCreatorPreview(event.data);
    });
  }

  const reveal = window.DigiCartGiftReveal.create(scene, card, status, typewriter, () => {
    replayButton.hidden = false;
    document.querySelector("[data-gift-prompt]").textContent = "Ta carte est là.";
    ribbonButton.disabled = true;
  });
  const cakeReveal = window.DigiCartCakeReveal.create(
    cakeScene,
    card,
    status,
    typewriter,
    () => {
      replayButton.hidden = false;
      blowButton.disabled = true;
      micButton.disabled = true;
      document.querySelector("[data-cake-prompt]").textContent = "Ta carte est là.";
    },
    (message) => {
      micStatus.textContent = message;
    },
    () => {
      playOptionalSound();
    },
  );
  const magicalReveal = window.DigiCartMagicalCardReveal.create(
    magicalScene,
    magicalCover,
    magicalCard,
    status,
    document.querySelector("[data-magical-prompt]"),
    magicalReplay,
    () => {
      const skipButton = document.querySelector("[data-skip-reveal]");
      skipButton.hidden = true;
      if (document.activeElement === magicalCover || document.activeElement === skipButton) {
        magicalReplay.focus({ preventScroll: true });
      }
    },
  );

  async function downloadCardImage(button) {
    const target = revealMode === "magical-card"
      ? magicalCard
      : document.querySelector("[data-card-art]");
    const revealed = revealMode === "magical-card"
      ? !magicalCard.hidden
      : card.dataset.visible === "true";
    if (!publicToken || target.hidden || !revealed) {
      downloadStatus.textContent = "Ouvre d’abord la carte pour la télécharger.";
      return;
    }

    button.disabled = true;
    downloadStatus.textContent = "Préparation de l’image de la carte…";
    try {
      await document.fonts.ready;
      const { toPng } = await import("https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/+esm");
      const imageUrl = await toPng(target, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#fffdf8",
      });
      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = "digicart-carte.png";
      link.click();
      downloadStatus.textContent = "L’image de ta carte a été téléchargée.";
    } catch (error) {
      console.error("Card image export failed:", error);
      downloadStatus.textContent = "Le téléchargement n’a pas fonctionné sur cet appareil. La carte reste accessible via son lien.";
    } finally {
      button.disabled = false;
    }
  }

  downloadButtons.forEach((button) => {
    button.addEventListener("click", () => downloadCardImage(button));
  });

  if (magicalTypewriter) {
    magicalCover.addEventListener("click", () => {
      magicalTypewriter.start(() => {}, window.matchMedia("(prefers-reduced-motion: reduce)").matches || motionDisabled);
    });
    magicalReplay.addEventListener("click", () => magicalTypewriter.reset());
    document.querySelector("[data-skip-reveal]").addEventListener("click", () => magicalTypewriter.finish());
  }

  function playOptionalSound() {
    if (!soundToggle.checked) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;

    const audio = new AudioContextConstructor();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(660, audio.currentTime);
    oscillator.frequency.setValueAtTime(880, audio.currentTime + 0.12);
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, audio.currentTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.32);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.34);
    oscillator.addEventListener("ended", () => audio.close(), { once: true });
  }

  magicalCover.addEventListener("click", playOptionalSound);

  document.querySelector("[data-open-invitation]").addEventListener("click", () => {
    intro.hidden = true;
    giftStage.hidden = false;
    if (revealMode === "magical-card") {
      magicalScene.hidden = false;
      scene.hidden = true;
      cakeScene.hidden = true;
      magicalCover.focus();
      status.textContent = "Touche la carte pour la déplier.";
    } else if (revealMode === "cake") {
      scene.hidden = true;
      cakeScene.hidden = false;
      magicalScene.hidden = true;
      document.querySelector("[data-gift-prompt]").hidden = true;
      blowButton.focus();
      status.textContent = "Souffle ou touche le bouton pour éteindre les bougies.";
    } else {
      cakeScene.hidden = true;
      magicalScene.hidden = true;
      scene.hidden = false;
      document.querySelector("[data-gift-prompt]").hidden = false;
      ribbonButton.focus();
      status.textContent = "Tire ou touche le ruban pour ouvrir le cadeau.";
    }
  });

  ribbonButton.addEventListener("click", () => {
    reveal.open();
    playOptionalSound();
  });

  blowButton.addEventListener("click", () => {
    cakeReveal.extinguish();
  });

  micButton.addEventListener("click", () => {
    cakeReveal.requestMicrophone();
  });

  document.querySelector("[data-skip-reveal]").addEventListener("click", () => {
    if (revealMode === "cake") {
      cakeReveal.skip();
    } else if (revealMode === "magical-card") {
      magicalReveal.skip();
    } else {
      reveal.disableMotion();
      reveal.open();
    }
  });

  replayButton.addEventListener("click", () => {
    replayButton.hidden = true;
    if (revealMode === "cake") {
      document.querySelector("[data-cake-prompt]").textContent = "Fais un vœu, puis souffle les bougies";
      cakeReveal.reset();
      blowButton.disabled = false;
      micButton.disabled = false;
    } else {
      document.querySelector("[data-gift-prompt]").textContent = "Tire le ruban pour découvrir ta carte";
      reveal.reset();
      ribbonButton.disabled = false;
    }
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    (revealMode === "cake" ? blowButton : ribbonButton).focus({ preventScroll: true });
  });

  magicalReplay.addEventListener("click", () => {
    document.querySelector("[data-skip-reveal]").hidden = false;
  });

  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (event) => {
    if (event.matches) {
      reveal.disableMotion();
      cakeReveal.disableMotion();
      magicalReveal.disableMotion();
      if (magicalTypewriter) magicalTypewriter.finish();
    }
  });

  if (creatorPreview) {
    intro.hidden = true;
    giftStage.hidden = false;
    scene.hidden = true;
    cakeScene.hidden = true;
    magicalScene.hidden = true;
    document.querySelector("[data-gift-prompt]").hidden = true;
    card.dataset.visible = "true";
    card.dataset.revealStage = "read";
    card.setAttribute("aria-hidden", "false");
  } else if (motionDisabled || (revealMode !== "gift" && revealMode !== "cake" && revealMode !== "magical-card") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    intro.hidden = true;
    giftStage.hidden = false;
    const immediateMode = revealMode === "cake" ? "cake" : revealMode === "magical-card" ? "magical-card" : "gift";
    scene.hidden = immediateMode !== "gift";
    cakeScene.hidden = immediateMode !== "cake";
    magicalScene.hidden = immediateMode !== "magical-card";
    if (immediateMode === "magical-card") {
      if (magicalTypewriter) magicalTypewriter.finish();
      magicalReveal.skip();
    } else if (immediateMode === "cake") {
      cakeReveal.skip();
      document.querySelector("[data-cake-prompt]").textContent = "Ta carte est prête.";
    } else {
      reveal.disableMotion();
      reveal.open();
      document.querySelector("[data-gift-prompt]").textContent = "Ta carte est prête.";
    }
  }
})();
