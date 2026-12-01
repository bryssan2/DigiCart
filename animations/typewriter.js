(function () {
  function createTypewriter(element) {
    let text = element.textContent.trim();
    let characters = [];
    let tracks = [];
    let isTracklist = false;
    let duration = 0;
    let accessibleText;
    let visualText;
    let trackRows = [];
    let progressValue;
    let timer;
    let frame;
    let index = 0;

    function build() {
      characters = Array.from(text);
      isTracklist = element.dataset.renderer === "retro-mixtape";
      tracks = isTracklist
        ? (text.match(/[^.!?]+[.!?]?/g) || [text]).map((line) => line.trim()).filter(Boolean)
        : [];
      duration = isTracklist
        ? Math.min(3800, Math.max(1400, tracks.length * 520))
        : Math.min(1650, Math.max(450, characters.length * 12));
      accessibleText = document.createElement("span");
      visualText = document.createElement("span");
      trackRows = [];
      progressValue = undefined;

      accessibleText.className = "sr-only";
      accessibleText.textContent = text;
      visualText.className = "typewriter-visual";
      visualText.setAttribute("aria-hidden", "true");

      if (isTracklist && tracks.length) {
        visualText.classList.add("retro-tracklist");
        const list = document.createElement("span");
        list.className = "retro-track-rows";
        trackRows = tracks.map((title, trackIndex) => {
          const row = document.createElement("span");
          row.className = "retro-track-row";
          const number = document.createElement("span");
          number.className = "retro-track-number";
          number.textContent = String(trackIndex + 1).padStart(2, "0");
          const name = document.createElement("span");
          name.className = "retro-track-title";
          name.textContent = title;
          const durationLabel = document.createElement("span");
          durationLabel.className = "retro-track-duration";
          durationLabel.textContent = `0:${String(18 + (title.length * 7 + trackIndex * 11) % 42).padStart(2, "0")}`;
          row.append(number, name, durationLabel);
          list.append(row);
          return row;
        });
        visualText.append(list);
        const progress = document.createElement("span");
        progress.className = "retro-track-progress";
        progress.setAttribute("aria-hidden", "true");
        progressValue = document.createElement("span");
        progressValue.className = "retro-track-progress-value";
        progress.append(progressValue);
        visualText.append(progress);
      } else {
        characters.forEach((character) => {
          const span = document.createElement("span");
          span.className = "typewriter-character";
          span.textContent = character;
          visualText.append(span);
        });
      }

      element.replaceChildren(accessibleText, visualText);
      index = 0;
    }

    function clearAnimation() {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      timer = undefined;
      frame = undefined;
    }

    function finish() {
      clearAnimation();
      index = characters.length;
      visualText.classList.add("is-complete");
      visualText.querySelectorAll(".typewriter-character").forEach((character) => {
        character.classList.add("is-visible");
      });
      trackRows.forEach((row) => row.classList.add("is-visible"));
      if (progressValue) progressValue.style.width = "100%";
    }

    function reset() {
      clearAnimation();
      index = 0;
      visualText.classList.remove("is-complete");
      visualText.querySelectorAll(".typewriter-character").forEach((character) => {
        character.classList.remove("is-visible");
      });
      trackRows.forEach((row) => row.classList.remove("is-visible"));
      if (progressValue) progressValue.style.width = "0%";
    }

    function update(nextText) {
      clearAnimation();
      text = String(nextText).trim();
      build();
    }

    function start(onComplete, reducedMotion) {
      reset();
      if (reducedMotion) {
        finish();
        onComplete();
        return;
      }

      const startTime = window.performance.now();
      if (isTracklist && trackRows.length) {
        function revealTracks(now) {
          const progress = Math.min((now - startTime) / duration, 1);
          const visibleCount = Math.ceil(progress * trackRows.length);
          trackRows.forEach((row, rowIndex) => {
            if (rowIndex < visibleCount) row.classList.add("is-visible");
          });
          progressValue.style.width = `${Math.round(progress * 100)}%`;
          if (progress === 1) {
            finish();
            timer = window.setTimeout(onComplete, 70);
            return;
          }
          frame = window.requestAnimationFrame(revealTracks);
        }
        frame = window.requestAnimationFrame(revealTracks);
        return;
      }

      function revealFrame(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const nextIndex = Math.floor(progress * characters.length);
        while (index < nextIndex) {
          visualText.children[index].classList.add("is-visible");
          index += 1;
        }

        if (progress === 1) {
          finish();
          timer = window.setTimeout(onComplete, 70);
          return;
        }
        frame = window.requestAnimationFrame(revealFrame);
      }
      frame = window.requestAnimationFrame(revealFrame);
    }

    build();
    return {
      start,
      reset,
      finish,
      update,
      get duration() {
        return duration;
      },
    };
  }

  window.DigiCartTypewriter = { create: createTypewriter };
})();
