(function () {
  const namespace = "http://www.w3.org/2000/svg";
  const slots = window.DigiCartDoodleSlots.slots;

  function makeSlot(slot, index) {
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("class", `doodle-slot doodle-slot--${slot.id}`);
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `À REMPLACER — ${slot.name}`);
    svg.setAttribute("data-replaceable-doodle", slot.id);
    svg.style.setProperty("--doodle-order", String(index));

    slot.paths.forEach((pathData) => {
      const path = document.createElementNS(namespace, "path");
      path.setAttribute("d", pathData);
      path.setAttribute("pathLength", "1");
      path.setAttribute("class", "doodle-path");
      svg.append(path);
    });

    return svg;
  }

  function mount(container) {
    if (!container || container.dataset.doodlesMounted === "true") return;
    const fragment = document.createDocumentFragment();
    slots.forEach((slot, index) => fragment.append(makeSlot(slot, index)));
    container.append(fragment);
    container.dataset.doodlesMounted = "true";
  }

  document.querySelectorAll("[data-doodle-layer]").forEach(mount);
  window.DigiCartDoodleRenderer = { mount, slots };
})();
