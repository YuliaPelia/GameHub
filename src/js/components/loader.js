// Page preloader: covers the page until its first content is ready.
// Markup lives in html/sections/preloader.html and is visible by default.

/**
 * Hide the page preloader.
 */
export function hideLoader() {
  document
    .querySelector("[data-preloader]")
    ?.classList.add("preloader--hidden");
}
