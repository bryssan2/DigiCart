(function () {
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = motionPreference.matches;
  const scenes = Array.from(document.querySelectorAll(".hero-scene, .home-scene, .final-scene"));
  const gallery = document.querySelector("[data-model-gallery]");
  const previous = document.querySelector("[data-gallery-prev]");
  const next = document.querySelector("[data-gallery-next]");
  const hero = document.querySelector(".hero-scene");

  if (!reduceMotion) {
    document.documentElement.classList.add("motion-ready");

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.16 },
      );

      scenes.forEach((scene) => {
        if (scene !== hero) observer.observe(scene);
      });
    } else {
      scenes.forEach((scene) => {
        if (scene !== hero) scene.classList.add("is-visible");
      });
    }

    motionPreference.addEventListener("change", (event) => {
      reduceMotion = event.matches;
      if (reduceMotion) scenes.forEach((scene) => scene.classList.add("is-visible"));
    });

    if (hero) {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => hero.classList.add("is-visible"));
      });
    }
  } else {
    scenes.forEach((scene) => scene.classList.add("is-visible"));
  }

  function scrollGallery(direction) {
    if (!gallery) return;
    const firstCard = gallery.querySelector(".model-card");
    if (!firstCard) return;
    const gap = Number.parseFloat(window.getComputedStyle(gallery).columnGap) || 0;
    gallery.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  if (previous) previous.addEventListener("click", () => scrollGallery(-1));
  if (next) next.addEventListener("click", () => scrollGallery(1));
})();
