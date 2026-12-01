(function () {
  const registry = window.DigiCartBirthdayModels;
  const gallery = document.querySelector("[data-birthday-models]");

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function makePopPreview() {
    const preview = makeElement("div", "model-art model-art-pop");
    preview.setAttribute("role", "img");
    preview.setAttribute("aria-label", "Aperçu POP PARTY : affiche colorée, portrait en demi-teinte et formes pop");
    preview.append(
      makeElement("span", "pop-preview-tape"),
      makeElement("span", "pop-preview-shape"),
    );

    const frame = makeElement("span", "pop-preview-photo-frame");
    const photo = document.createElement("img");
    photo.className = "pop-preview-photo";
    photo.src = "../assets/demo-portrait.svg";
    photo.alt = "";
    photo.loading = "lazy";
    frame.append(photo);
    preview.append(frame);
    preview.append(
      makeElement("span", "pop-preview-name", "TON PRÉNOM"),
      makeElement("span", "pop-preview-sticker", "TON JOUR"),
      makeElement("span", "pop-preview-spark", "✦"),
    );
    return preview;
  }

  function makeTypePreview() {
    const preview = makeElement("div", "model-art model-art-type");
    preview.setAttribute("role", "img");
    preview.setAttribute("aria-label", "Aperçu TYPE EXPLOSION : prénom géant et message sur une bande de couleur");
    preview.append(
      makeElement("span", "type-preview-back", "TON"),
      makeElement("span", "type-preview-front", "PRÉNOM"),
      makeElement("span", "type-preview-echo", "JOUR"),
      makeElement("span", "type-preview-band", "C’EST TON JOUR"),
    );
    return preview;
  }

  function makeMagazinePreview() {
    const preview = makeElement("div", "model-art model-art-magazine");
    preview.setAttribute("role", "img");
    preview.setAttribute("aria-label", "Aperçu BIRTHDAY MAGAZINE : couverture éditoriale avec portrait, gros titre et bandeaux");
    const photo = document.createElement("img");
    photo.className = "magazine-preview-photo";
    photo.src = "../assets/demo-portrait.svg";
    photo.alt = "";
    photo.loading = "lazy";
    const frame = makeElement("span", "magazine-preview-photo-frame");
    frame.append(photo);
    preview.append(
      makeElement("span", "magazine-preview-masthead", "LE NUMÉRO"),
      makeElement("span", "magazine-preview-edition", "ÉDITION SPÉCIALE · N° 01"),
      frame,
      makeElement("span", "magazine-preview-color-block"),
      makeElement("span", "magazine-preview-name", "PRÉNOM"),
      makeElement("span", "magazine-preview-coverline", "AUJOURD’HUI, TOUT EST À TOI"),
      makeElement("span", "magazine-preview-footer", "UN NUMÉRO RIEN QUE POUR TOI"),
    );
    return preview;
  }

  function createCassetteSvg(className) {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("viewBox", "0 0 360 228");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Cassette audio illustrée, sans nom d’artiste");

    const body = document.createElementNS(namespace, "path");
    body.setAttribute("class", "cassette-body");
    body.setAttribute("d", "M28 18 332 18 346 36 346 190 326 210 34 210 14 190 14 38Z");
    svg.append(body);

    const label = document.createElementNS(namespace, "path");
    label.setAttribute("class", "cassette-label");
    label.setAttribute("d", "M40 34H320V128H40Z");
    svg.append(label);

    const labelText = document.createElementNS(namespace, "text");
    labelText.setAttribute("x", "180");
    labelText.setAttribute("y", "75");
    labelText.setAttribute("class", "cassette-handwriting");
    labelText.setAttribute("text-anchor", "middle");
    labelText.textContent = "Une face pour toi";
    svg.append(labelText);

    const windowShape = document.createElementNS(namespace, "path");
    windowShape.setAttribute("class", "cassette-window");
    windowShape.setAttribute("d", "M70 144H290L310 190H50Z");
    svg.append(windowShape);

    [120, 240].forEach((cx) => {
      const reel = document.createElementNS(namespace, "g");
      reel.setAttribute("class", "cassette-reel");
      reel.setAttribute("transform", `translate(${cx} 165)`);
      const ring = document.createElementNS(namespace, "circle");
      ring.setAttribute("r", "18");
      ring.setAttribute("class", "cassette-reel-ring");
      const hub = document.createElementNS(namespace, "circle");
      hub.setAttribute("r", "6");
      hub.setAttribute("class", "cassette-reel-hub");
      const spoke = document.createElementNS(namespace, "path");
      spoke.setAttribute("d", "M0-15V-6");
      spoke.setAttribute("class", "cassette-reel-spoke");
      reel.append(ring, hub, spoke);
      svg.append(reel);
    });

    const screwPaths = [
      [34, 36],
      [326, 36],
      [34, 190],
      [326, 190],
    ];
    screwPaths.forEach(([cx, cy]) => {
      const screw = document.createElementNS(namespace, "circle");
      screw.setAttribute("cx", String(cx));
      screw.setAttribute("cy", String(cy));
      screw.setAttribute("r", "4");
      screw.setAttribute("class", "cassette-screw");
      svg.append(screw);
    });
    return svg;
  }

  function makeMixtapePreview() {
    const preview = makeElement("div", "model-art model-art-mixtape");
    preview.setAttribute("role", "img");
    preview.setAttribute("aria-label", "Aperçu RETRO MIXTAPE : cassette illustrée, étiquette manuscrite et pistes numérotées");
    const cassette = createCassetteSvg("preview-cassette");
    cassette.setAttribute("aria-hidden", "true");
    preview.append(cassette);
    const list = makeElement("span", "mixtape-preview-list", "01  ·  TON SOURIRE\n02  ·  CETTE JOURNÉE\n03  ·  NOS SOUVENIRS");
    preview.append(list, makeElement("span", "mixtape-preview-progress"));
    return preview;
  }

  function makeMemoryPreview() {
    const preview = makeElement("div", "model-art model-art-memory");
    preview.setAttribute("role", "img");
    preview.setAttribute("aria-label", "Aperçu MEMORY BOOK : polaroid, pellicule, timbre et notes manuscrites");

    const photo = document.createElement("img");
    photo.className = "memory-preview-photo";
    photo.src = "../assets/demo-portrait.svg";
    photo.alt = "";
    photo.loading = "lazy";

    const frame = makeElement("span", "memory-preview-polaroid");
    frame.append(photo, makeElement("span", "memory-preview-caption", "un jour à garder"));
    const filmstrip = makeElement("span", "memory-preview-filmstrip");
    for (let index = 0; index < 5; index += 1) {
      filmstrip.append(makeElement("i"));
    }
    preview.append(
      makeElement("span", "memory-preview-paper"),
      filmstrip,
      frame,
      makeElement("span", "memory-preview-tape", "UN PETIT SOUVENIR"),
      makeElement("span", "memory-preview-stamp", "POUR<br>TOI"),
      makeElement("span", "memory-preview-note", "Je garde<br />ce moment."),
    );
    return preview;
  }

  function makeDoodlePreview() {
    const preview = makeElement("div", "model-art model-art-doodle");
    preview.setAttribute("role", "img");
    preview.setAttribute("aria-label", "Aperçu DOODLE LOVE : message manuscrit entouré de dessins au trait");
    const layer = makeElement("div", "doodle-love-art");
    layer.dataset.doodleLayer = "";
    layer.dataset.doodleVariant = "gallery";
    preview.append(
      layer,
      makeElement("span", "doodle-preview-message", "Pour toi,<br />un grand jour !"),
      makeElement("span", "doodle-preview-tape", "UN PETIT MOT"),
    );
    window.DigiCartDoodleRenderer.mount(layer);
    return preview;
  }

  function makePlaceholder(model) {
    const placeholder = makeElement("div", "model-art model-art-placeholder");
    placeholder.setAttribute("role", "img");
    placeholder.setAttribute("aria-label", `Aperçu de ${model.name} en préparation`);
    placeholder.append(
      makeElement("span", "placeholder-number", model.number),
      makeElement("span", "placeholder-caption", "Aperçu en préparation"),
    );
    return placeholder;
  }

  function makeModelCard(model) {
    const article = makeElement("article", `birthday-model-card${model.status === "ready" ? " is-ready" : " is-placeholder"}`);
    article.style.setProperty("--model-accent", model.accent);

    const previewBuilders = {
      "pop-party": makePopPreview,
      "type-explosion": makeTypePreview,
      "birthday-magazine": makeMagazinePreview,
      "retro-mixtape": makeMixtapePreview,
      "memory-book": makeMemoryPreview,
      "doodle-love": makeDoodlePreview,
    };
    const preview = previewBuilders[model.renderer]
      ? previewBuilders[model.renderer]()
      : makePlaceholder(model);
    const details = makeElement("div", "model-details");
    const title = makeElement("h3", "model-name", model.name);
    details.append(title);

    if (model.status === "ready") {
      details.append(makeElement("p", "model-description", model.description));
      if (gallery.hasAttribute("data-creation-picker")) {
        const button = makeElement("button", "model-cta", "Choisir ce modèle");
        button.type = "button";
        button.dataset.selectModel = model.id;
        button.setAttribute("aria-pressed", "false");
        details.append(button);
      } else {
        const link = makeElement("a", "model-cta", "Personnaliser ce modèle");
        link.href = `./create-card.html?model=${encodeURIComponent(model.id)}`;
        details.append(link);
      }
    } else {
      details.append(makeElement("p", "model-status", "Aperçu en préparation"));
    }

    article.append(preview, details);
    return article;
  }

  registry.list.forEach((model) => gallery.append(makeModelCard(model)));
  document.documentElement.classList.add("birthday-ready");

  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!motionPreference.matches) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.documentElement.classList.add("birthday-motion-start");
      });
    });
  } else {
    document.documentElement.classList.add("birthday-motion-start");
  }

  motionPreference.addEventListener("change", (event) => {
    if (event.matches) document.documentElement.classList.add("birthday-motion-start");
  });
})();
