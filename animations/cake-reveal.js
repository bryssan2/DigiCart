(function () {
  const EXTINGUISH_MS = 850;
  const CARD_SETTLE_MS = 260;
  const TITLE_DROP_MS = 720;
  const PHOTO_ENTRY_MS = 620;
  const MIC_TIMEOUT_MS = 15000;
  const PUFF_THRESHOLD = 0.085;
  const PUFF_HOLD_MS = 100;

  function createCakeReveal(scene, card, status, typewriter, onComplete, onMicStatus, onExtinguish) {
    let timers = [];
    let frame;
    let stream;
    let audioContext;
    let reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let completed = false;

    function clearTimers() {
      timers.forEach(window.clearTimeout);
      timers = [];
    }

    function stopMicrophone() {
      window.cancelAnimationFrame(frame);
      frame = undefined;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = undefined;
      }
      if (audioContext && audioContext.state !== "closed") {
        audioContext.close();
      }
      audioContext = undefined;
    }

    function showCardImmediately() {
      clearTimers();
      stopMicrophone();
      completed = true;
      scene.dataset.state = "out";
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
          completed = true;
          onComplete();
        }, reduceMotion);
      }, CARD_SETTLE_MS + TITLE_DROP_MS + PHOTO_ENTRY_MS));
    }

    function extinguish() {
      if (scene.dataset.state !== "lit") return;
      stopMicrophone();
      scene.dataset.state = "extinguishing";
      onMicStatus("Les bougies s’éteignent…");
      onExtinguish();

      if (reduceMotion) {
        onMicStatus("Les bougies sont éteintes.");
        showCardImmediately();
        return;
      }

      timers.push(window.setTimeout(() => {
        scene.dataset.state = "out";
        onMicStatus("Les bougies sont éteintes.");
        revealCard();
      }, EXTINGUISH_MS));
    }

    async function requestMicrophone() {
      if (scene.dataset.state !== "lit") return;
      if (!window.isSecureContext) {
        onMicStatus("Le micro nécessite une connexion HTTPS. Le bouton tactile reste disponible.");
        return;
      }
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
        onMicStatus("Le micro est indisponible sur cet appareil ou navigateur. Utilise le bouton tactile.");
        return;
      }
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        onMicStatus("La détection du souffle n’est pas prise en charge ici. Utilise le bouton tactile.");
        return;
      }

      onMicStatus("Autorisation du micro demandée. Tu peux aussi toucher le bouton.");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
      } catch (error) {
        const denied = error && (error.name === "NotAllowedError" || error.name === "PermissionDeniedError");
        const unavailable = error && (error.name === "NotFoundError" || error.name === "DevicesNotFoundError");
        onMicStatus(denied
          ? "Accès au micro refusé. Le bouton tactile fonctionne toujours."
          : unavailable
            ? "Aucun micro détecté. Le bouton tactile fonctionne toujours."
            : "Le micro n’a pas pu démarrer. Le bouton tactile fonctionne toujours.");
        return;
      }

      if (scene.dataset.state !== "lit") {
        stopMicrophone();
        return;
      }

      try {
        audioContext = new AudioContextConstructor();
        if (audioContext.state === "suspended") {
          await audioContext.resume();
        }
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        const samples = new Float32Array(analyser.fftSize);
        let loudSince = 0;
        const timeout = window.setTimeout(() => {
          stopMicrophone();
          onMicStatus("Temps d’écoute terminé. Tu peux réessayer ou toucher le bouton.");
        }, MIC_TIMEOUT_MS);
        timers.push(timeout);

        onMicStatus("Micro prêt. Souffle doucement près du micro, ou touche le bouton.");
        const detectPuff = (now) => {
          if (!stream || scene.dataset.state !== "lit") return;
          analyser.getFloatTimeDomainData(samples);
          let sum = 0;
          for (let index = 0; index < samples.length; index += 1) {
            sum += samples[index] * samples[index];
          }
          const rms = Math.sqrt(sum / samples.length);
          if (rms >= PUFF_THRESHOLD) {
            if (!loudSince) loudSince = now;
            if (now - loudSince >= PUFF_HOLD_MS) {
              window.clearTimeout(timeout);
              extinguish();
              return;
            }
          } else {
            loudSince = 0;
          }
          frame = window.requestAnimationFrame(detectPuff);
        };
        frame = window.requestAnimationFrame(detectPuff);
      } catch (error) {
        stopMicrophone();
        onMicStatus("La détection du souffle a échoué. Le bouton tactile fonctionne toujours.");
      }
    }

    function skip() {
      showCardImmediately();
    }

    function reset() {
      clearTimers();
      stopMicrophone();
      completed = false;
      scene.dataset.state = "lit";
      card.dataset.visible = "false";
      card.dataset.revealStage = "card";
      card.setAttribute("aria-hidden", "true");
      typewriter.reset();
      status.textContent = "Le gâteau est prêt.";
      onMicStatus("Le micro n’est pas activé. Tu peux aussi toucher le bouton.");
    }

    function disableMotion() {
      reduceMotion = true;
      if (scene.dataset.state !== "lit" || card.dataset.visible === "true") {
        showCardImmediately();
      }
    }

    reset();

    return { extinguish, requestMicrophone, skip, reset, disableMotion, stopMicrophone };
  }

  window.DigiCartCakeReveal = { create: createCakeReveal };
})();
