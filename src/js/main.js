import { initEvents } from "./events.js";
import { initGameNavigation } from "./game-navigation.js";
import { hideLoader } from "./components/loader.js";

// Application entry point.
async function init() {
  initEvents();
  initGameNavigation();

  // Sections load independently, so one failed request doesn't break the rest.
  const sections = await Promise.allSettled([
    import("./components/hero-card.js"),
    import("./components/featured-card.js"),
    import("./components/popular-cards.js"),
    import("./components/allGames.js"),
  ]);

  sections
    .filter(({ status }) => status === "rejected")
    .forEach(({ reason }) => console.error("Section failed to load", reason));

  hideLoader();
}

init();
