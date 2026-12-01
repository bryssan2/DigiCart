(function () {
  const fixtures = {
    photo: {
      recipient: "Awa",
      sender: "Yao",
      message: "Que cette journée soit remplie de rires, de douceur et de tout ce qui te fait sourire.",
      photo: "../assets/demo-portrait.svg",
    },
    "no-photo": {
      recipient: "Mariam",
      sender: "Inès",
      message: "À la personne qui transforme les journées ordinaires en souvenirs précieux. Je te souhaite une année lumineuse, pleine de projets fous, de belles rencontres et de raisons de rire chaque jour. Profite de chaque instant : aujourd’hui, c’est ta journée !",
      photo: null,
    },
    "long-message": {
      recipient: "Koffi",
      sender: "Nadia",
      message: "Aujourd’hui, je voulais prendre le temps de te rappeler combien ta présence compte. Merci pour les conversations qui durent, les encouragements au bon moment et tous ces souvenirs qu’on construit sans même s’en rendre compte. Je te souhaite une nouvelle année remplie de belles surprises, de projets qui te ressemblent et de moments simples qui font du bien. Continue d’avancer à ta façon, avec ton énergie et ton grand cœur. Joyeux anniversaire, et vivement la prochaine aventure ensemble !",
      photo: "../assets/demo-portrait.svg",
    },
  };

  window.DigiCartRecipientFixtures = {
    fixtures,
    models: window.DigiCartBirthdayModels.byId,
  };
})();
