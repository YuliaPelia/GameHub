import { fetchGames, fetchGenres, fetchGameById } from "../api/games-api.js";
import { createGameCard } from "./game-card.js";
import {
  createPaginationState,
  getVisiblePages,
} from "../services/pagination.js";
import { refs } from "../refs.js";

const searchInput = document.querySelector(".games__input");
const gamesGenres = document.querySelector(".games__list--categories");
const resultsCount = document.querySelector(".games__subtitle");
const prevBtn = document.querySelector('[data-page="prev"]');
const nextBtn = document.querySelector('[data-page="next"]');
const pagesWrap = document.querySelector("[data-pages]");
const gamesWrapper = document.querySelector("[data-games-wrapper]");
const gamesLoader = document.querySelector("[data-games-loader]");
const gamesStatus = document.querySelector("[data-games-status]");
const gamesStatusTitle = document.querySelector("[data-games-status-title]");
const gamesStatusText = document.querySelector("[data-games-status-text]");
const gamesRetryBtn = document.querySelector("[data-games-retry]");

const filters = { search: "", genres: "" };

const pagination = createPaginationState(8);

function renderGames(games) {
  refs.gamesList.innerHTML = games.map(createGameCard).join("");
}

// The previous cards stay in place (dimmed) so the page height doesn't jump.
function setLoading(isLoading) {
  gamesLoader.hidden = !isLoading;
  gamesWrapper.classList.toggle("games__wrapper--loading", isLoading);
  gamesWrapper.setAttribute("aria-busy", String(isLoading));
}

function showStatus(title, text = "", canRetry = false) {
  gamesStatusTitle.textContent = title;
  gamesStatusText.textContent = text;
  gamesRetryBtn.hidden = !canRetry;
  gamesStatus.hidden = false;
}

function hideStatus() {
  gamesStatus.hidden = true;
}

function showEmptyStatus() {
  const genre = gamesGenres.querySelector(".chosen")?.textContent.trim();
  const conditions = [];

  if (filters.search) conditions.push(`for “${filters.search}”`);
  if (filters.genres) conditions.push(`in the “${genre}” genre`);

  showStatus(
    "No games found",
    `We couldn't find any games ${conditions.join(" ")}`.trim() +
      ". Try another genre or search.",
  );
}

function getTotalPages() {
  return Math.ceil(pagination.total / pagination.pageSize) || 0;
}

function updateNavigation(data = {}) {
  const totalPages = getTotalPages();
  const items = getVisiblePages(pagination.page, totalPages);

  pagesWrap.innerHTML = items
    .map((item) => {
      if (item === "...") {
        return "...";
      }

      const isCurrent = item === pagination.page;
      return `<button type="button" class="games__buttons${
        isCurrent ? " chosen" : ""
      }" data-page-number="${item}">${item}</button>`;
    })
    .join("");
  prevBtn.disabled = pagination.page <= 1;
  nextBtn.disabled = pagination.page >= totalPages || !data.next;
  resultsCount.textContent = `${pagination.total} results`;
}

let lastRequestId = 0;

async function loadGames() {
  const requestId = ++lastRequestId;
  const params = {
    page: pagination.page,
    page_size: pagination.pageSize,
  };

  if (filters.search) params.search = filters.search;
  if (filters.genres) params.genres = filters.genres;

  hideStatus();
  setLoading(true);

  let data;

  try {
    data = await fetchGames(params);
  } catch {
    if (requestId !== lastRequestId) return;

    setLoading(false);
    pagination.total = 0;
    renderGames([]);
    updateNavigation();
    resultsCount.textContent = "";
    showStatus("Failed to load games", "Please try again.", true);
    return;
  }

  // A newer filter/search was applied while this request was in flight.
  if (requestId !== lastRequestId) return;

  const games = data.results ?? [];

  setLoading(false);
  pagination.total = data.count ?? 0;
  renderGames(games);
  updateNavigation(data);

  if (games.length) {
    hideStatus();
  } else {
    showEmptyStatus();
  }
}

const genres = await fetchGenres();
const list = document.querySelector(".games__list--categories");

const createCategory = function (genre) {
  const categorieItem = document.createElement("li");
  categorieItem.classList.add("games__items--categories");

  const categorieButton = document.createElement("button");
  categorieButton.classList.add("games__buttons");

  categorieButton.textContent = genre.name;
  // The API filters by slug, which can differ from the visible name (e.g. RPG).
  categorieButton.dataset.genre = genre.slug;

  categorieItem.append(categorieButton);
  list.append(categorieItem);
};

if (genres) {
  genres.forEach((genre) => {
    createCategory(genre);
  });
} else {
  alert("Something went wrong");
}

await loadGames();

searchInput.addEventListener("input", async (e) => {
  filters.search = e.target.value.trim();
  pagination.page = 1;
  await loadGames();
});

const listCategories = document.querySelectorAll(".games__items--categories");

gamesGenres.addEventListener("click", async (e) => {
  const currentItem = e.target.closest(".games__items--categories");
  if (!currentItem) return;

  listCategories.forEach((item) => {
    item.querySelector(".games__buttons").classList.remove("chosen");
  });
  const genreButton = currentItem.querySelector(".games__buttons");
  genreButton.classList.add("chosen");

  filters.genres = genreButton.dataset.genre ?? "";
  pagination.page = 1;
  await loadGames();
});

gamesRetryBtn.addEventListener("click", loadGames);

prevBtn.addEventListener("click", async () => {
  if (pagination.page <= 1) return;
  pagination.page -= 1;
  await loadGames();
});

nextBtn.addEventListener("click", async () => {
  const totalPages = getTotalPages();
  if (pagination.page >= totalPages) return;
  pagination.page += 1;
  await loadGames();
});

pagesWrap.addEventListener("click", async (e) => {
  const pageBtn = e.target.closest("[data-page-number]");
  if (!pageBtn) return;

  const page = Number(pageBtn.dataset.pageNumber);
  if (page === pagination.page) return;

  pagination.page = page;
  await loadGames();
});

refs.gamesList.addEventListener("click", async (event) => {
  const likeBtn = event.target.closest(".game-card__likeBtn");
  if (!likeBtn) return;

  const card = likeBtn.closest(".game-card");
  const gameId = card.dataset.id;

  const savedFavorites = JSON.parse(localStorage.getItem("library")) || [];

  if (!savedFavorites.includes(gameId)) {
    const gameCard = await fetchGameById(gameId);
    savedFavorites.push(gameCard);
    localStorage.setItem("library", JSON.stringify(savedFavorites));
    likeBtn.classList.add("is-active");
  } else {
    const updatedFavorites = savedFavorites.filter((id) => id !== gameId);
    localStorage.setItem("library", JSON.stringify(updatedFavorites));
    likeBtn.classList.remove("is-active");
  }
});
