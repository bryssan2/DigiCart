const previewCards = document.querySelectorAll(".preview-card");

previewCards.forEach((card) => {
  card.addEventListener("click", () => {
    const isSelected = card.getAttribute("aria-pressed") === "true";
    card.setAttribute("aria-pressed", String(!isSelected));
  });
});
