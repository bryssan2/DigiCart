(function () {
  const registry = window.DigiCartBirthdayModels;
  const gallery = document.querySelector("[data-birthday-models]");
  const form = document.querySelector("[data-creator-form]");
  const photoInput = document.querySelector("[data-photo-input]");
  const photoStatus = document.querySelector("[data-photo-status]");
  const photoImage = document.querySelector("[data-photo-image]");
  const photoPreview = document.querySelector("[data-photo-preview]");
  const previewDialog = document.querySelector("[data-preview-dialog]");
  const previewFrame = document.querySelector("[data-preview-frame]");
  const inlinePreviewFrame = document.querySelector("[data-inline-preview-frame]");
  const previewFrames = [previewFrame, inlinePreviewFrame];
  const params = new URLSearchParams(window.location.search);
  const revealModes = {
    gift: {
      name: "Le cadeau",
      description: "La personne ouvre le paquet pour découvrir ta carte.",
    },
    cake: {
      name: "Le gâteau",
      description: "La personne souffle les bougies ou touche le bouton pour découvrir sa carte.",
    },
    "magical-card": {
      name: "La carte magique",
      description: "La carte se déplie et laisse apparaître ton message.",
    },
  };
  const suggestions = {
    touchant: [
      "Je suis content·e de t’avoir dans ma vie. Aujourd’hui, c’est à ton tour d’être célébré·e.",
      "J’espère que cette journée te donnera autant le sourire que tu m’en donnes.",
      "Merci pour les bons moments qu’on a déjà partagés. Il y en aura d’autres.",
      "Je te souhaite une année remplie de choses qui te font vraiment plaisir.",
      "Tu comptes pour moi. Je voulais simplement que tu le saches aujourd’hui.",
      "J’espère que tu prendras le temps de profiter de cette journée comme tu l’aimes.",
      "Une nouvelle année commence. Qu’elle t’apporte de belles surprises et de beaux projets.",
      "Je pense à toi aujourd’hui. Joyeux anniversaire, et profite bien de ta journée.",
    ],
    drole: [
      "Joyeux anniversaire ! Tu prends de l’âge, mais je ne dirai rien de plus.",
      "Aujourd’hui, tu as le droit à la plus grosse part. Profites-en avant demain.",
      "Une bougie de plus, mais toujours la même technique pour éviter de partager le gâteau.",
      "Joyeux anniversaire ! Cette carte est arrivée à l’heure. Pour le cadeau, on en reparle.",
      "Aujourd’hui, tu choisis le programme. C’est écrit dans les règles de l’anniversaire.",
      "Souffle bien : il y a assez de bougies pour éclairer toute la pièce.",
      "Je te souhaite une journée sans réunion, sans corvée et avec beaucoup de gâteau.",
      "Bon anniversaire ! On ne compte pas les bougies, on compte les parts.",
    ],
    complice: [
      "À nous les prochaines sorties, les longues discussions et les fous rires.",
      "Tu sais que je pense à toi. On se retrouve bientôt pour fêter ça ?",
      "Joyeux anniversaire ! Garde-moi une part, tu sais que je compte dessus.",
      "Avec toi, même les journées ordinaires finissent en bonne histoire.",
      "On a déjà de beaux souvenirs. Hâte d’en ajouter d’autres avec toi.",
      "Passe une journée à ton image. On se raconte tout ça bientôt.",
      "C’est ton jour. Je te laisse choisir où on va fêter ça.",
      "Joyeux anniversaire ! La suite, on la fête ensemble.",
    ],
    simple: [
      "Joyeux anniversaire ! Passe une très belle journée.",
      "Je te souhaite une belle journée et une bonne année à venir.",
      "Bon anniversaire ! J’espère que tu vas bien en profiter.",
      "Une pensée pour toi aujourd’hui. Joyeux anniversaire !",
      "Je te souhaite plein de bonnes choses pour cette nouvelle année.",
      "Profite bien de ta journée. On se voit bientôt.",
      "Que cette année t’apporte de beaux projets et de bons moments.",
      "Très bon anniversaire ! À bientôt pour fêter ça.",
    ],
  };

  const state = {
    step: 1,
    model: null,
    reveal: "gift",
    photo: null,
    orderId: null,
    creationKey: null,
    orderHasPhoto: false,
  };
  let fieldsValidated = false;
  const fields = {
    recipient: form.elements.namedItem("recipient"),
    sender: form.elements.namedItem("sender"),
    message: form.elements.namedItem("message"),
  };
  const nextButtons = document.querySelectorAll("[data-next-step]");

  form.addEventListener("submit", (event) => event.preventDefault());

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function modelFromId(id) {
    return id && Object.prototype.hasOwnProperty.call(registry.byId, id)
      ? registry.byId[id]
      : null;
  }

  function setModel(model) {
    state.model = model;
    gallery.querySelectorAll("[data-select-model]").forEach((button) => {
      const selected = button.dataset.selectModel === model.id;
      button.closest(".birthday-model-card").classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
      button.textContent = selected ? "Modèle choisi" : "Choisir ce modèle";
    });
    document.querySelector("[data-model-status]").textContent = state.orderId
      ? `La commande est enregistrée avec ${model.name}.`
      : `Tu as choisi ${model.name}. Tu pourras encore changer de carte avant de continuer.`;
    document.querySelector('[data-next-step="2"]').disabled = false;
    state.reveal = model.compatibleRevealModes.includes(state.reveal) ? state.reveal : model.compatibleRevealModes[0];
    renderRevealOptions();
    syncPreviewSummary();
    configurePreviewFrames();
  }

  function renderRevealOptions() {
    const container = document.querySelector("[data-reveal-options]");
    container.replaceChildren();
    state.model.compatibleRevealModes.forEach((modeKey) => {
      const mode = revealModes[modeKey];
      if (!mode) return;
      const label = makeElement("label", "reveal-choice");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "reveal-mode";
      radio.value = modeKey;
      radio.checked = state.reveal === modeKey;
      radio.addEventListener("change", () => {
        state.reveal = modeKey;
        syncPreviewSummary();
        configurePreviewFrames();
      });
      label.append(radio, makeElement("strong", "", mode.name), makeElement("span", "", mode.description));
      container.append(label);
    });
  }

  function currentPayload() {
    return {
      type: "digicart-creation-preview",
      recipient: fields.recipient.value.trim(),
      sender: fields.sender.value.trim(),
      message: fields.message.value.trim(),
      photo: state.photo ? state.photo.dataUrl : null,
      model: state.model ? state.model.id : "",
      reveal: state.reveal,
    };
  }

  function previewUrl() {
    const query = new URLSearchParams({
      creatorPreview: "1",
      model: state.model.id,
      reveal: state.reveal,
      motion: "off",
    });
    return `./card.html?${query.toString()}`;
  }

  function postPreviewUpdate() {
    if (!state.model) return;
    const targetOrigin = window.location.origin === "null" ? "*" : window.location.origin;
    const url = previewUrl();
    previewFrames.forEach((frame) => {
      if (frame.dataset.url === url && frame.contentWindow) {
        frame.contentWindow.postMessage(currentPayload(), targetOrigin);
      }
    });
  }

  function configurePreviewFrames() {
    if (!state.model) return;
    document.querySelector("[data-inline-preview-prompt]").hidden = true;
    inlinePreviewFrame.hidden = false;
    const nextUrl = previewUrl();
    previewFrames.forEach((frame) => {
      if (frame.dataset.url !== nextUrl) {
        frame.dataset.url = nextUrl;
        frame.src = nextUrl;
      } else {
        postPreviewUpdate();
      }
    });
  }

  function openPreview() {
    if (!state.model) return;
    configurePreviewFrames();
    if (!previewDialog.open) previewDialog.showModal();
  }

  function setStep(step, focusHeading) {
    state.step = step;
    document.querySelectorAll("[data-step-panel]").forEach((panel) => {
      panel.hidden = Number(panel.dataset.stepPanel) !== step;
    });
    document.querySelectorAll("[data-progress-step]").forEach((item) => {
      const itemStep = Number(item.dataset.progressStep);
      if (itemStep === step) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
      if (itemStep < step) item.classList.add("is-complete");
      else item.classList.remove("is-complete");
    });
    document.querySelector("[data-step-counter]").textContent = `Étape ${step} sur 5`;

    if (step === 4) {
      syncPreviewSummary();
      postPreviewUpdate();
    }
    if (step === 5) renderRecap();

    if (focusHeading) {
      const heading = document.querySelector(`[data-step-panel="${step}"] h2`);
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
      heading.removeAttribute("tabindex");
      window.scrollTo({
        top: document.querySelector(".creator-progress").getBoundingClientRect().top + window.scrollY,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
  }

  function validateFields() {
    fieldsValidated = true;
    let valid = true;
    const errors = {
      recipient: fieldErrorMessage("recipient"),
      sender: fieldErrorMessage("sender"),
      message: fields.message.value.trim() ? "" : "Écris quelques mots ou choisis une idée à adapter.",
    };

    Object.entries(errors).forEach(([name, error]) => {
      const field = fields[name];
      const errorElement = document.querySelector(`[data-error-for="${name}"]`);
      errorElement.textContent = error;
      errorElement.hidden = !error;
      field.setAttribute("aria-invalid", String(Boolean(error)));
      if (error) valid = false;
    });

    const formError = document.querySelector("[data-form-error]");
    formError.textContent = valid ? "" : "Il manque encore quelques détails. Regarde les champs signalés.";
    formError.hidden = valid;
    return valid;
  }

  function fieldErrorMessage(name) {
    const field = fields[name];
    if ((name === "recipient" || name === "sender") && [...field.value].length > 32) {
      return "Ce prénom est un peu long pour la carte. Essaie une version plus courte.";
    }
    if (field.value.trim()) return "";
    if (name === "recipient") return "Quel prénom veux-tu voir sur la carte ?";
    if (name === "sender") return "Ajoute ton prénom pour signer la carte.";
    return "Écris quelques mots ou choisis une idée à adapter.";
  }

  function clearFieldError(field) {
    const errorElement = document.querySelector(`[data-error-for="${field.name}"]`);
    const error = fieldErrorMessage(field.name);
    if (error && (fieldsValidated || field.value.trim())) {
      errorElement.textContent = error;
      errorElement.hidden = false;
      field.setAttribute("aria-invalid", "true");
    } else {
      errorElement.textContent = "";
      errorElement.hidden = true;
      field.removeAttribute("aria-invalid");
    }
    const hasInvalidField = Boolean(form.querySelector('[aria-invalid="true"]'));
    document.querySelector("[data-form-error]").hidden = !hasInvalidField;
  }

  function addSummaryItem(container, label, value) {
    const item = makeElement("div", "creator-summary-item");
    item.append(makeElement("strong", "", label), makeElement("span", "", value));
    container.append(item);
  }

  function syncPreviewSummary() {
    const summary = document.querySelector("[data-preview-summary]");
    if (!summary || !state.model) return;
    summary.replaceChildren();
    addSummaryItem(summary, "Modèle", state.model.name);
    addSummaryItem(summary, "Révélation", revealModes[state.reveal].name);
    addSummaryItem(summary, "Pour", fields.recipient.value.trim() || "À compléter");
    addSummaryItem(summary, "De", fields.sender.value.trim() || "À compléter");
    addSummaryItem(summary, "Ton message", fields.message.value.trim() || "À compléter");
    addSummaryItem(summary, "Photo", state.photo || state.orderHasPhoto ? "Ajoutée" : "Sans photo");
  }

  function renderRecap() {
    const recap = document.querySelector("[data-creator-recap]");
    recap.replaceChildren();
    addSummaryItem(recap, "Modèle", state.model.name);
    addSummaryItem(recap, "Pour", fields.recipient.value.trim());
    addSummaryItem(recap, "De", fields.sender.value.trim());
    addSummaryItem(recap, "Ton message", fields.message.value.trim());
    addSummaryItem(recap, "Photo", state.photo
      ? `Ajoutée · ${state.photo.filename}`
      : state.orderHasPhoto
        ? "Ajoutée"
        : "Sans photo");
    addSummaryItem(recap, "Découverte", revealModes[state.reveal].name);
    document.querySelector("[data-confirmation]").hidden = true;
  }

  function countMessageCharacters() {
    document.querySelector("[data-message-count]").textContent = `${[...fields.message.value].length} / 500`;
  }

  function renderSuggestions() {
    Object.entries(suggestions).forEach(([tone, messages]) => {
      const panel = document.querySelector(`[data-suggestion-panel="${tone}"]`);
      messages.forEach((message) => {
        const button = makeElement("button", "", message);
        button.type = "button";
        button.addEventListener("click", () => {
          fields.message.value = message;
          countMessageCharacters();
          clearFieldError(fields.message);
          postPreviewUpdate();
          fields.message.focus();
        });
        panel.append(button);
      });
    });
  }

  function setPhotoStatus(message, stateName) {
    photoStatus.textContent = message;
    if (stateName) photoStatus.dataset.state = stateName;
    else delete photoStatus.dataset.state;
  }

  function decodeImage(file) {
    if (typeof window.createImageBitmap === "function") {
      return window.createImageBitmap(file).then((bitmap) => ({
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      }));
    }

    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => resolve({
        source: image,
        width: image.naturalWidth,
        height: image.naturalHeight,
        close: () => URL.revokeObjectURL(objectUrl),
      });
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Le fichier image ne peut pas être décodé."));
      };
      image.src = objectUrl;
    });
  }

  function canvasBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob && blob.type === "image/jpeg") resolve(blob);
        else reject(new Error("La compression de la photo a échoué."));
      }, "image/jpeg", quality);
    });
  }

  async function compressPhoto(file) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      throw new Error("Format refusé. Choisis une image JPEG, PNG ou WebP.");
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error("Cette photo dépasse la limite de 10 Mo.");
    }

    const decoded = await decodeImage(file);
    try {
      const maxDimension = Math.max(decoded.width, decoded.height);
      if (!Number.isFinite(maxDimension) || maxDimension < 1) {
        throw new Error("Le fichier ne contient pas une image valide.");
      }
      const scale = Math.min(1, 1600 / maxDimension);
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) throw new Error("La compression d’image n’est pas disponible sur cet appareil.");

      for (const resize of [1, 0.8, 0.65]) {
        const width = Math.max(1, Math.round(decoded.width * scale * resize));
        const height = Math.max(1, Math.round(decoded.height * scale * resize));
        canvas.width = width;
        canvas.height = height;
        context.fillStyle = "#fffdf8";
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";
        context.fillRect(0, 0, width, height);
        context.drawImage(decoded.source, 0, 0, width, height);
        for (const quality of [0.84, 0.74, 0.64, 0.54]) {
          const blob = await canvasBlob(canvas, quality);
          if (blob.size <= 1024 * 1024) return blob;
        }
      }
      throw new Error("La photo reste trop lourde après compression. Choisis une image plus petite.");
    } finally {
      decoded.close();
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("La photo compressée n’a pas pu être lue."));
      reader.readAsDataURL(blob);
    });
  }

  async function handlePhotoSelection() {
    const file = photoInput.files && photoInput.files[0];
    photoInput.value = "";
    if (!file) return;

    setPhotoStatus("La photo se prépare…", "loading");
    const photoAddButton = document.querySelector("[data-photo-add]");
    const photoRemoveButton = document.querySelector("[data-photo-remove]");
    photoAddButton.disabled = true;
    photoRemoveButton.disabled = true;
    try {
      const compressed = await compressPhoto(file);
      const dataUrl = await blobToDataUrl(compressed);
      state.photo = { dataUrl, filename: file.name, size: compressed.size };
      photoImage.src = dataUrl;
      photoPreview.hidden = false;
      document.querySelector("[data-photo-filename]").textContent =
        `${file.name} · ${(compressed.size / 1024).toFixed(0)} Ko`;
      photoAddButton.hidden = true;
      photoRemoveButton.hidden = false;
      setPhotoStatus(`La photo est prête (${(compressed.size / 1024).toFixed(0)} Ko).`, "success");
      postPreviewUpdate();
      syncPreviewSummary();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Cette photo n’a pas pu être ajoutée. Essaie avec une autre image.";
      setPhotoStatus(message, "error");
    } finally {
      photoAddButton.disabled = false;
      photoRemoveButton.disabled = false;
    }
  }

  function removePhoto() {
    state.photo = null;
    photoImage.removeAttribute("src");
    photoPreview.hidden = true;
    document.querySelector("[data-photo-add]").hidden = false;
    document.querySelector("[data-photo-remove]").hidden = true;
    setPhotoStatus("Photo retirée. La carte fonctionne aussi sans image.", "success");
    postPreviewUpdate();
    syncPreviewSummary();
  }

  function activateToneTab(tab, focus) {
    const tone = tab.dataset.toneTab;
    document.querySelectorAll("[data-tone-tab]").forEach((item) => {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    document.querySelectorAll("[data-suggestion-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.suggestionPanel !== tone;
    });
    if (focus) tab.focus();
  }

  gallery.addEventListener("click", (event) => {
    const button = event.target.closest("[data-select-model]");
    if (!button) return;
    const model = modelFromId(button.dataset.selectModel);
    if (model) setModel(model);
  });

  nextButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = Number(button.dataset.nextStep);
      if (!state.model) {
        setStep(1, false);
        return;
      }
      if (target === 3 && !validateFields()) {
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      if (target === 5 && !validateFields()) {
        setStep(2, true);
        return;
      }
      setStep(target, true);
    });
  });

  document.querySelectorAll("[data-previous-step]").forEach((button) => {
    button.addEventListener("click", () => setStep(Number(button.dataset.previousStep), true));
  });

  Object.values(fields).forEach((field) => {
    field.addEventListener("input", () => {
      clearFieldError(field);
      if (field === fields.message) countMessageCharacters();
      syncPreviewSummary();
      postPreviewUpdate();
    });
  });

  document.querySelectorAll("[data-tone-tab]").forEach((tab) => {
    tab.addEventListener("click", () => activateToneTab(tab, false));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const tabs = [...document.querySelectorAll("[data-tone-tab]")];
      const currentIndex = tabs.indexOf(tab);
      const nextIndex = event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : (currentIndex + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
      activateToneTab(tabs[nextIndex], true);
    });
  });

  document.querySelectorAll("[data-open-preview]").forEach((button) => {
    button.addEventListener("click", openPreview);
  });
  document.querySelector("[data-close-preview]").addEventListener("click", () => previewDialog.close());
  previewFrames.forEach((frame) => frame.addEventListener("load", postPreviewUpdate));
  previewDialog.addEventListener("click", (event) => {
    if (event.target === previewDialog) previewDialog.close();
  });

  document.querySelector("[data-photo-add]").addEventListener("click", () => photoInput.click());
  document.querySelector("[data-photo-remove]").addEventListener("click", removePhoto);
  photoInput.addEventListener("change", handlePhotoSelection);

  const paymentStatus = document.querySelector("[data-payment-status]");
  const paymentMessage = document.querySelector("[data-payment-message]");
  const paymentLink = document.querySelector("[data-open-payment]");
  const shareDetails = document.querySelector("[data-share-details]");
  const shareUrlInput = document.querySelector("[data-share-url]");
  const shareMessage = document.querySelector("[data-share-message]");
  const confirmButton = document.querySelector("[data-confirm]");
  const newCardButton = document.querySelector("[data-new-card]");
  let paymentPollTimer = null;
  let paymentPollAttempts = 0;
  let restoredOrder = false;
  let paymentLinkWarning = "";

  function showPaymentMessage(message, stateName) {
    paymentStatus.hidden = false;
    paymentStatus.dataset.state = stateName || "pending";
    paymentMessage.textContent = message;
  }

  function lockOrderEditing() {
    form.querySelectorAll("input, textarea, button").forEach((element) => {
      element.disabled = true;
    });
    gallery.querySelectorAll("[data-select-model]").forEach((button) => {
      button.disabled = true;
    });
    document.querySelectorAll('input[name="reveal-mode"]').forEach((input) => {
      input.disabled = true;
    });
    document.querySelector('[data-previous-step="1"]').disabled = true;
    document.querySelector('[data-previous-step="2"]').disabled = true;
  }

  function setPaymentLink(url) {
    if (!url) return;
    paymentLink.href = url;
    paymentLink.hidden = false;
  }

  function hidePaymentLink() {
    paymentLink.hidden = true;
    paymentLink.removeAttribute("href");
  }

  function updateOrderStatus(order) {
    if (order.status === "published" && order.share_token) {
      const cardUrl = new URL("./card.html", window.location.href);
      cardUrl.searchParams.set("token", order.share_token);
      shareUrlInput.value = cardUrl.toString();
      shareDetails.hidden = false;
      hidePaymentLink();
      showPaymentMessage("Paiement confirmé. La carte est publiée et son lien est prêt à partager.", "success");
      window.clearTimeout(paymentPollTimer);
      return true;
    }

    if (order.status === "failed" || order.status === "cancelled") {
      hidePaymentLink();
      confirmButton.textContent = order.status === "failed" ? "Réessayer le paiement" : confirmButton.textContent;
      showPaymentMessage(
        order.status === "failed"
          ? "Jèko a signalé un échec. Tu peux réessayer sur cette même commande."
          : "Cette commande a été annulée.",
        "error",
      );
      window.clearTimeout(paymentPollTimer);
      return true;
    }

    if (order.status === "expired") {
      hidePaymentLink();
      showPaymentMessage("La période de disponibilité de cette carte est terminée.", "error");
      window.clearTimeout(paymentPollTimer);
      return true;
    }

    confirmButton.textContent = "Vérifier ou ouvrir le paiement";
    showPaymentMessage(
      paymentLinkWarning || (paymentLink.hidden
        ? "Commande conservée. Utilise le bouton pour vérifier le lien auprès de Jèko; la carte ne sera publiée qu’après confirmation serveur."
        : "Lien vérifié auprès de Jèko. Ouvre-le pour payer; la carte ne sera publiée qu’après confirmation serveur."),
      paymentLinkWarning ? "error" : "pending",
    );
    return false;
  }

  async function checkOrderStatus() {
    if (!state.orderId) return;
    try {
      const order = await window.DigiCartSupabase.getOrderStatus(state.orderId);
      if (order.card && !restoredOrder) {
        state.model = modelFromId(order.card.model);
        state.reveal = order.card.reveal;
        state.orderHasPhoto = order.card.has_photo;
        fields.recipient.value = order.card.recipient;
        fields.sender.value = order.card.sender;
        fields.message.value = order.card.message;
        countMessageCharacters();
        if (state.model) setModel(state.model);
        syncPreviewSummary();
        if (state.model) renderRecap();
        setStep(5, false);
        restoredOrder = true;
      }
      const finished = updateOrderStatus(order);
      if (finished && order.status === "published") {
        newCardButton.hidden = false;
        confirmButton.hidden = true;
      }
      if (!finished && paymentPollAttempts < 60) {
        paymentPollAttempts += 1;
        paymentPollTimer = window.setTimeout(checkOrderStatus, 5000);
      }
    } catch (error) {
      showPaymentMessage(
        paymentLinkWarning || error.message || "Le statut du paiement est temporairement indisponible.",
        "error",
      );
      if (paymentPollAttempts < 60) {
        paymentPollAttempts += 1;
        paymentPollTimer = window.setTimeout(checkOrderStatus, 10000);
      }
    }
  }

  function currentCreationKey() {
    if (state.creationKey) return state.creationKey;
    try {
      state.creationKey = sessionStorage.getItem("digicart-creation-key");
      if (!state.creationKey) {
        state.creationKey = crypto.randomUUID();
        sessionStorage.setItem("digicart-creation-key", state.creationKey);
      }
      return state.creationKey;
    } catch (error) {
      throw new Error("Le navigateur ne permet pas de conserver l’identifiant de commande. Vérifie ses paramètres de stockage.");
    }
  }

  async function startPayment() {
    confirmButton.disabled = true;
    paymentLinkWarning = "";
    hidePaymentLink();
    paymentPollAttempts = 0;
    try {
      await window.DigiCartSupabase.getSession();
      if (!state.orderId) {
        if (state.model.compatibleRevealModes.includes(state.reveal) === false) {
          throw new Error("Choisis un mode de découverte compatible avec cette carte.");
        }
        showPaymentMessage("La carte est enregistrée de façon sécurisée…", "pending");
        const order = await window.DigiCartSupabase.createOrder({
          client_request_id: currentCreationKey(),
          recipient: fields.recipient.value.trim(),
          sender: fields.sender.value.trim(),
          message: fields.message.value.trim(),
          model: state.model.id,
          reveal: state.reveal,
          photo: state.photo ? state.photo.dataUrl : null,
        });
        state.orderId = order.order_id;
        state.orderHasPhoto = Boolean(state.photo);
        localStorage.setItem("digicart-last-order-id", state.orderId);
        sessionStorage.removeItem("digicart-creation-key");
        state.creationKey = null;
        lockOrderEditing();
        syncPreviewSummary();
      }

      showPaymentMessage("Le lien de paiement sécurisé est en préparation…", "pending");
      const result = await window.DigiCartSupabase.createPayment(state.orderId);
      if (result.state === "ready") {
        paymentLinkWarning = "";
        setPaymentLink(result.payment_url);
        showPaymentMessage("Commande enregistrée. Ouvre le lien Jèko pour payer 700 FCFA. La confirmation reviendra ici après vérification serveur.", "pending");
      } else if (result.state === "unavailable") {
        paymentLinkWarning = result.message || "Jèko indique que le lien ne peut plus recevoir de paiement. La commande reste en attente de confirmation vérifiée.";
        showPaymentMessage(paymentLinkWarning, "error");
      } else if (result.state === "creating") {
        paymentLinkWarning = result.message || "La création du lien doit être vérifiée. Ne relance pas une seconde demande.";
        showPaymentMessage(paymentLinkWarning, "pending");
      } else if (result.state === "failed") {
        paymentLinkWarning = result.message || "Jèko a refusé la création du lien. Tu peux réessayer sur cette même commande.";
        showPaymentMessage(paymentLinkWarning, "error");
      } else {
        showPaymentMessage(result.message || "Le paiement est en cours de vérification. La page cherchera automatiquement sa confirmation.", "pending");
      }
      checkOrderStatus();
    } catch (error) {
      if (error.response?.state === "paid") {
        paymentLinkWarning = "";
        paymentPollAttempts = 0;
        checkOrderStatus();
      } else {
        paymentLinkWarning = error.message || "Le paiement ne peut pas être préparé pour le moment.";
        showPaymentMessage(paymentLinkWarning, "error");
        if (state.orderId) checkOrderStatus();
      }
    } finally {
      confirmButton.disabled = false;
    }
  }

  let linkRevalidationInProgress = false;
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || !state.orderId || paymentLink.hidden || linkRevalidationInProgress) return;
    linkRevalidationInProgress = true;
    hidePaymentLink();
    try {
      const result = await window.DigiCartSupabase.createPayment(state.orderId);
      if (result.state === "ready") {
        paymentLinkWarning = "";
        setPaymentLink(result.payment_url);
      } else if (result.state === "unavailable") {
        paymentLinkWarning = result.message || "Jèko indique que le lien ne peut plus recevoir de paiement. La commande reste en attente de confirmation vérifiée.";
        showPaymentMessage(paymentLinkWarning, "error");
      } else {
        paymentLinkWarning = "La disponibilité du lien n’a pas pu être confirmée. Il reste masqué; vérifie la commande avant de réessayer.";
        showPaymentMessage(paymentLinkWarning, "error");
      }
    } catch (error) {
      if (error.response?.state === "paid") {
        paymentLinkWarning = "";
        paymentPollAttempts = 0;
        checkOrderStatus();
      } else {
        paymentLinkWarning = "La disponibilité du lien ne peut pas être vérifiée pour le moment. Il reste masqué; réessaie sans créer une nouvelle commande.";
        showPaymentMessage(paymentLinkWarning, "error");
      }
    } finally {
      linkRevalidationInProgress = false;
    }
  });

  confirmButton.addEventListener("click", startPayment);
  document.querySelector("[data-check-order]").addEventListener("click", () => {
    paymentPollAttempts = 0;
    checkOrderStatus();
  });
  document.querySelector("[data-copy-share]").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(shareUrlInput.value);
      shareMessage.textContent = "Lien copié. Tu peux maintenant l’envoyer.";
    } catch (error) {
      shareUrlInput.focus();
      shareUrlInput.select();
      shareMessage.textContent = "La copie automatique n’est pas disponible. Le lien est sélectionné : copie-le manuellement.";
    }
  });
  newCardButton.addEventListener("click", () => {
    window.clearTimeout(paymentPollTimer);
    localStorage.removeItem("digicart-last-order-id");
    sessionStorage.removeItem("digicart-creation-key");
    state.orderId = null;
    state.creationKey = null;
    state.model = null;
    state.reveal = "gift";
    state.photo = null;
    state.orderHasPhoto = false;
    restoredOrder = false;
    fields.recipient.value = "";
    fields.sender.value = "";
    fields.message.value = "";
    fieldsValidated = false;
    countMessageCharacters();
    Object.values(fields).forEach((field) => {
      field.disabled = false;
      field.removeAttribute("aria-invalid");
      const error = document.querySelector(`[data-error-for="${field.name}"]`);
      error.textContent = "";
      error.hidden = true;
    });
    form.querySelectorAll("button").forEach((button) => {
      button.disabled = false;
    });
    gallery.querySelectorAll("[data-select-model]").forEach((button) => {
      button.disabled = false;
      button.setAttribute("aria-pressed", "false");
      button.textContent = "Choisir ce modèle";
      button.closest(".birthday-model-card").classList.remove("is-selected");
    });
    document.querySelectorAll('input[name="reveal-mode"]').forEach((input) => {
      input.disabled = false;
    });
    document.querySelector('[data-previous-step="1"]').disabled = false;
    document.querySelector('[data-previous-step="2"]').disabled = false;
    photoImage.removeAttribute("src");
    photoPreview.hidden = true;
    document.querySelector("[data-photo-add]").hidden = false;
    document.querySelector("[data-photo-remove]").hidden = true;
    setPhotoStatus("Tu peux continuer sans photo.", "");
    hidePaymentLink();
    shareDetails.hidden = true;
    paymentStatus.hidden = true;
    confirmButton.hidden = false;
    confirmButton.disabled = false;
    confirmButton.textContent = "Enregistrer et passer au paiement";
    newCardButton.hidden = true;
    setStep(1, true);
  });

  renderSuggestions();
  countMessageCharacters();
  const initialModel = modelFromId(params.get("model"));
  if (initialModel) {
    setModel(initialModel);
    setStep(2, false);
  }

  const savedOrderId = localStorage.getItem("digicart-last-order-id");
  if (savedOrderId) {
    state.orderId = savedOrderId;
    lockOrderEditing();
    showPaymentMessage("Vérification de ta commande enregistrée…", "pending");
    checkOrderStatus();
  }
})();
