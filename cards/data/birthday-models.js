(function () {
  const compatibleRevealModes = ["gift", "cake", "magical-card"];
  const models = [
    {
      id: "pop-party",
      name: "POP PARTY",
      number: "01",
      accent: "#F43F8C",
      status: "ready",
      renderer: "pop-party",
      compatibleRevealModes,
      description: "Une affiche pop, des couleurs franches et une photo en demi-teinte.",
    },
    {
      id: "type-explosion",
      name: "TYPE EXPLOSION",
      number: "02",
      accent: "#FF6B35",
      status: "ready",
      renderer: "type-explosion",
      compatibleRevealModes,
      description: "Le prénom devient l’affiche : grand, coloré et plein d’énergie.",
    },
    {
      id: "birthday-magazine",
      name: "BIRTHDAY MAGAZINE",
      number: "03",
      accent: "#3155D9",
      status: "ready",
      renderer: "birthday-magazine",
      compatibleRevealModes,
      description: "Une couverture éditoriale à son nom, comme un numéro rien qu’à lui.",
    },
    {
      id: "retro-mixtape",
      name: "RETRO MIXTAPE",
      number: "04",
      accent: "#E8B923",
      status: "ready",
      renderer: "retro-mixtape",
      compatibleRevealModes,
      description: "Une cassette illustrée et des mots transformés en face A.",
    },
    {
      id: "memory-book",
      name: "MEMORY BOOK",
      number: "05",
      accent: "#B7D93D",
      status: "ready",
      renderer: "memory-book",
      compatibleRevealModes,
      description: "Un carnet de souvenirs fait de photos, de notes et de papier à garder.",
    },
    {
      id: "doodle-love",
      name: "DOODLE LOVE",
      number: "06",
      accent: "#3155D9",
      status: "ready",
      renderer: "doodle-love",
      compatibleRevealModes,
      description: "Des mots au feutre entourés de dessins tracés à la main.",
    },
  ];

  const byId = {};
  models.forEach((model) => {
    byId[model.id] = model;
  });

  window.DigiCartBirthdayModels = { list: models, byId };
})();
