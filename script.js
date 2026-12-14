const $ = (id) => document.getElementById(id);
const state = { items: [], query: "", category: "All", sort: "featured" };

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

function card(x) {
  const img = x.thumbnail
    ? `<img src="${esc(x.thumbnail)}" alt="" loading="lazy" onerror="this.outerHTML='<div class=ph>${esc((x.title || "C")[0].toUpperCase())}</div>'">`
    : `<div class="ph">${esc((x.title || "C")[0].toUpperCase())}</div>`;
  const tags = (x.tags || [])
    .slice(0, 4)
    .map((t) => `<span>${esc(t)}</span>`)
    .join("");
  return `<a class="card" href="${esc(x.path)}">${img}<div class="card-body"><div class="card-meta"><span>${esc(x.category || "")}</span><span>${esc(x.date || "")}</span></div><h3>${esc(x.title)}</h3><p>${esc(x.description || "")}</p><div class="card-tags">${tags}</div></div></a>`;
}

function visible() {
  const q = state.query.toLowerCase();
  const list = state.items.filter(
    (x) =>
      (state.category === "All" || x.category === state.category) &&
      (!q ||
        [x.title, x.description, x.category, ...(x.tags || [])]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );
  const byDate = (a, b) => (b.date || "").localeCompare(a.date || "");

if (state.sort === "az") {
  list.sort((a, b) => a.title.localeCompare(b.title));
} else if (state.sort === "newest") {
  list.sort(byDate);
} else {
  list.sort(
    (a, b) =>
      (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
      (a.featured
        ? (a.featuredOrder ?? Infinity) - (b.featuredOrder ?? Infinity)
        : 0) ||
      byDate(a, b),
  );
}
  return list;
}

function render() {
  const list = visible();
  const filtering = state.query || state.category !== "All";
  const featured = filtering ? [] : list.filter((x) => x.featured);

  $("result-count").textContent = list.length;
  $("featured-label").hidden = !featured.length;
  $("featured-grid").hidden = !featured.length;
  $("featured-grid").innerHTML = featured.map(card).join("");
  $("all-heading").hidden = !list.length;
  $("library-grid").innerHTML = list.map(card).join("");
  $("empty-state").hidden = list.length > 0;
}

function buildFilters() {
  const cats = [
    ...new Set(state.items.map((x) => x.category).filter(Boolean)),
  ].sort();
  $("category-filters").innerHTML = ["All", ...cats]
    .map(
      (c) =>
        `<button class="filter-chip${c === state.category ? " selected" : ""}" data-category="${esc(c)}">${c === "All" ? "All entries" : esc(c)}</button>`,
    )
    .join("");
}

$("category-filters").addEventListener("click", (e) => {
  const b = e.target.closest("[data-category]");
  if (!b) return;
  state.category = b.dataset.category;
  document
    .querySelectorAll(".filter-chip")
    .forEach((c) => c.classList.toggle("selected", c === b));
  render();
});
$("search-input").addEventListener("input", (e) => {
  state.query = e.target.value.trim();
  render();
});
$("sort-select").addEventListener("change", (e) => {
  state.sort = e.target.value;
  render();
});
$("clear-filters").addEventListener("click", () => {
  state.query = "";
  state.category = "All";
  $("search-input").value = "";
  buildFilters();
  render();
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)
  ) {
    e.preventDefault();
    $("search-input").focus();
  }
});

fetch("library.json")
  .then((r) => {
    if (!r.ok) throw new Error();
    return r.json();
  })
  .then((data) => {
    state.items = data;
    buildFilters();
    render();
  })
  .catch(() => {
    $("library-grid").textContent = "Could not load library.json.";
  });
