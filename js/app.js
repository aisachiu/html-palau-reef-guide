(() => {
  "use strict";

  const GUIDE_STORAGE_KEY = "palau-guide:active";
  const PHOTO_PAGE_SIZE = 3;
  const GUIDES = {
    reef: {
      id: "reef",
      label: "Reef life",
      catalogueUrl: "palau.json",
      storageKey: "palau-reef-guide:checklist:v1",
      imageDir: "images/palau",
      creditsFile: "IMAGE-CREDITS.txt",
      exportPrefix: "palau-checklist",
      tick: "mask",
      kicker: "Chiu family · Palau · reef life",
    },
    birds: {
      id: "birds",
      label: "Birds",
      catalogueUrl: "birds.json",
      storageKey: "palau-birds-guide:checklist:v1",
      imageDir: "images/birds",
      creditsFile: "IMAGE-CREDITS-birds.txt",
      exportPrefix: "palau-birds-checklist",
      tick: "binoculars",
      kicker: "Chiu family · Palau · birds",
    },
  };

  const els = {
    title: document.getElementById("site-title"),
    lede: document.getElementById("site-lede"),
    seenCount: document.getElementById("seen-count"),
    totalCount: document.getElementById("total-count"),
    safety: document.getElementById("safety-note"),
    filters: document.getElementById("filters"),
    kicker: document.getElementById("site-kicker"),
    categoryFilter: document.getElementById("category-filter"),
    endemicsFilter: document.getElementById("endemics-filter"),
    sortOrder: document.getElementById("sort-order"),
    search: document.getElementById("search"),
    guideButtons: [...document.querySelectorAll(".guide-btn")],
    loadStatus: document.getElementById("load-status"),
    validateStatus: document.getElementById("validate-status"),
    views: {
      list: document.getElementById("view-list"),
      photos: document.getElementById("view-photos"),
      detail: document.getElementById("view-detail"),
      about: document.getElementById("view-about"),
    },
    viewButtons: [...document.querySelectorAll(".view-btn")],
    exportJson: document.getElementById("export-json"),
    exportCsv: document.getElementById("export-csv"),
    importFile: document.getElementById("import-file"),
    importDialog: document.getElementById("import-dialog"),
    importSummary: document.getElementById("import-summary"),
    toast: document.getElementById("toast"),
  };

  const state = {
    guide: "reef",
    catalogues: {},
    catalogue: null,
    items: [],
    categories: [],
    seen: {},
    view: "list",
    seenFilter: "all",
    category: "all",
    endemicsOnly: false,
    sort: "az",
    query: "",
    photoPage: 0,
    detailId: null,
    pendingImport: null,
    warnings: [],
  };

  function currentGuide() {
    return GUIDES[state.guide] || GUIDES.reef;
  }

  function loadSeen(storageKey) {
    try {
      const raw = localStorage.getItem(storageKey || currentGuide().storageKey);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return {};
      const seen = parsed.seen && typeof parsed.seen === "object" ? parsed.seen : parsed;
      const clean = {};
      for (const [id, value] of Object.entries(seen)) {
        if (!id) continue;
        if (value === true) {
          clean[id] = { seen: true, seenDate: null };
        } else if (value && typeof value === "object" && value.seen) {
          clean[id] = {
            seen: true,
            seenDate: typeof value.seenDate === "string" ? value.seenDate : null,
          };
        }
      }
      return clean;
    } catch {
      return {};
    }
  }

  function saveSeen() {
    localStorage.setItem(
      currentGuide().storageKey,
      JSON.stringify({ version: 1, guide: state.guide, updatedAt: new Date().toISOString(), seen: state.seen })
    );
  }

  function todayStamp() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }

  function isSeen(id) {
    return Boolean(state.seen[id] && state.seen[id].seen);
  }

  function setSeen(id, seen, seenDate) {
    if (seen) {
      state.seen[id] = {
        seen: true,
        seenDate: seenDate || (state.seen[id] && state.seen[id].seenDate) || todayStamp(),
      };
    } else {
      delete state.seen[id];
    }
    saveSeen();
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function binocularIcon() {
    return `
      <svg class="binocular-icon" viewBox="0 0 72 44" aria-hidden="true" focusable="false">
        <rect class="bino-body" x="6" y="12" width="26" height="22" rx="8" stroke-width="2.4"/>
        <rect class="bino-body" x="40" y="12" width="26" height="22" rx="8" stroke-width="2.4"/>
        <circle class="bino-lens" cx="19" cy="23" r="7"/>
        <circle class="bino-lens" cx="53" cy="23" r="7"/>
        <path d="M32 20h8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M32 27h8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <path class="mask-check" d="M14 23.5l3.2 3.2 7.2-8" fill="none" stroke="#0c3d4a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
  }

  function maskIcon() {
    return `
        <svg class="mask-icon" viewBox="0 0 72 44" aria-hidden="true" focusable="false">
          <path class="strap" d="M6 24c-3-1-5-4-5-8 0-5 4-8 8-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <path class="strap" d="M50 16c5-1 9 2 9 7 0 4-2 7-5 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <rect class="frame" x="12" y="10" width="38" height="26" rx="10" stroke-width="2.4"/>
          <ellipse class="lens" cx="24.5" cy="23" rx="8.2" ry="7.2"/>
          <ellipse class="lens" cx="37.5" cy="23" rx="8.2" ry="7.2"/>
          <path d="M31 28.5c1.2 2.4 3.8 2.4 5 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M50 14c7-3 12 1 12 8v12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M62 34c0 3-2 5-5 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
          <path class="mask-check" d="M27 23.5l3.2 3.2 7.2-8" fill="none" stroke="#0c3d4a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `;
  }

  function maskButton(item) {
    const seen = isSeen(item.id);
    const label = seen
      ? `Mark ${item.commonName} as not seen`
      : `Mark ${item.commonName} as seen`;
    const icon = currentGuide().tick === "binoculars" ? binocularIcon() : maskIcon();
    return `
      <button type="button" class="mask-btn" data-toggle="${escapeHtml(item.id)}"
        aria-pressed="${seen ? "true" : "false"}" aria-label="${escapeHtml(label)}"
        title="${escapeHtml(label)}">
        ${icon}
      </button>
    `;
  }

  function imageSources(item) {
    const dir = currentGuide().imageDir;
    const full = item.image || "";
    const thumb = item.image ? `${dir}/thumbs/${item.id}.jpg` : "";
    return { full, thumb };
  }

  function placeholderHtml(item) {
    return `<div class="photo-placeholder" role="img" aria-label="${escapeHtml(item.commonName)}: no photo yet">No photo yet</div>`;
  }

  function imgTag(item, kind) {
    const { full, thumb } = imageSources(item);
    if (!full) return placeholderHtml(item);
    const src = kind === "thumb" ? thumb : full;
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(item.commonName)}" loading="lazy" decoding="async" data-full="${escapeHtml(full)}">`;
  }

  function bindImageFallbacks(root) {
    root.querySelectorAll("img[data-full]").forEach((img) => {
      img.addEventListener("error", () => {
        if (img.dataset.fallback === "1") {
          img.removeAttribute("src");
          img.alt = `${img.alt} (photo unavailable)`;
          return;
        }
        img.dataset.fallback = "1";
        img.src = img.dataset.full;
      });
    });
  }

  function categoryLabel(id) {
    const found = state.categories.find((c) => c.id === id);
    return found ? found.label : id || "Other";
  }

  function matchesFilters(item) {
    if (state.category !== "all" && item.category !== state.category) return false;
    if (state.endemicsOnly && item.status !== "endemic" && item.category !== "endemics") return false;
    if (state.seenFilter === "seen" && !isSeen(item.id)) return false;
    if (state.seenFilter === "unseen" && isSeen(item.id)) return false;
    const q = state.query.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      item.commonName,
      item.scientificName,
      item.palauanName,
      item.idHint,
      item.categoryLabel,
      item.status,
      item.whereToSee,
      item.note,
      item.id,
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  }

  function compareNames(a, b) {
    const byName = a.commonName.localeCompare(b.commonName, "en", { sensitivity: "base" });
    if (byName !== 0) return byName;
    return (a.scientificName || "").localeCompare(b.scientificName || "", "en", { sensitivity: "base" });
  }

  function filteredItems() {
    const list = state.items.filter(matchesFilters);
    if (state.sort === "az") return list.slice().sort(compareNames);
    if (state.sort === "za") return list.slice().sort((a, b) => compareNames(b, a));
    return list;
  }

  function seenTotal() {
    return state.items.filter((item) => isSeen(item.id)).length;
  }

  function updateTotals() {
    const total = state.items.length;
    els.seenCount.textContent = String(seenTotal());
    els.totalCount.textContent = String(total);
  }

  function guideFromLocation() {
    const params = new URLSearchParams(location.search);
    const queryGuide = params.get("guide");
    if (queryGuide === "birds" || queryGuide === "reef") return queryGuide;
    const hash = (location.hash || "").replace(/^#/, "");
    if (hash === "birds" || hash.startsWith("birds/")) return "birds";
    if (hash === "reef" || hash.startsWith("reef/")) return "reef";
    try {
      const saved = localStorage.getItem(GUIDE_STORAGE_KEY);
      if (saved === "birds" || saved === "reef") return saved;
    } catch {
      /* ignore */
    }
    return "reef";
  }

  function parseHash() {
    const raw = (location.hash || "#list").replace(/^#/, "");
    const parts = raw.split("/");
    let view = parts[0];
    let maybeId = parts[1];
    if (view === "birds" || view === "reef") {
      view = parts[1] || "list";
      maybeId = parts[2];
    }
    if (view === "photos" || view === "detail" || view === "about" || view === "list") {
      state.view = view;
    } else {
      state.view = "list";
    }
    if (view === "detail" && maybeId) {
      state.detailId = decodeURIComponent(maybeId);
    }
  }

  function currentUrl() {
    let hash = `#${state.view}`;
    if (state.view === "detail" && state.detailId) {
      hash = `#detail/${encodeURIComponent(state.detailId)}`;
    }
    return `${location.pathname}?guide=${encodeURIComponent(state.guide)}${hash}`;
  }

  function writeHash() {
    const next = currentUrl();
    const now = `${location.pathname}${location.search}${location.hash}`;
    if (now !== next) {
      history.replaceState(null, "", next);
    }
  }

  function setView(view, detailId) {
    state.view = view;
    if (detailId) state.detailId = detailId;
    writeHash();
    render();
  }

  function ensureDetailId(list) {
    if (!list.length) {
      state.detailId = null;
      return;
    }
    if (!state.detailId || !list.some((item) => item.id === state.detailId)) {
      state.detailId = list[0].id;
    }
  }

  function listRow(item, showCategory) {
    const seenClass = isSeen(item.id) ? " is-seen" : "";
    const date = state.seen[item.id] && state.seen[item.id].seenDate;
    const category = showCategory
      ? `<span class="row-category">${escapeHtml(item.categoryLabel || categoryLabel(item.category))}</span>`
      : "";
    return `
      <li class="life-row${seenClass}">
        <a class="thumb-link" href="#detail/${encodeURIComponent(item.id)}" aria-label="Open ${escapeHtml(item.commonName)}">
          ${imgTag(item, "thumb")}
        </a>
        <div class="life-meta">
          <a href="#detail/${encodeURIComponent(item.id)}">
            <span class="common-name">${escapeHtml(item.commonName)}</span>
            <span class="scientific-name">${escapeHtml(item.scientificName || "")}</span>
            ${itemBadges(item)}
            ${category}
            <span class="id-hint">${escapeHtml(item.idHint || "")}</span>
            ${date ? `<span class="seen-date">Seen ${escapeHtml(date)}</span>` : ""}
          </a>
        </div>
        ${maskButton(item)}
      </li>
    `;
  }

  function renderList(list) {
    const root = els.views.list;
    if (!list.length) {
      root.innerHTML = `<p class="empty-state">Nothing matches these filters.</p>`;
      return;
    }
    if (state.sort === "az" || state.sort === "za") {
      const seen = list.filter((item) => isSeen(item.id)).length;
      root.innerHTML = `
        <section class="category-block">
          <div class="category-head">
            <h2>${state.sort === "za" ? "Z–A" : "A–Z"}</h2>
            <span class="category-count">Seen ${seen} / ${list.length}</span>
          </div>
          <ul class="life-list">${list.map((item) => listRow(item, true)).join("")}</ul>
        </section>
      `;
      bindImageFallbacks(root);
      return;
    }
    const groups = [];
    const byCat = new Map();
    for (const item of list) {
      const key = item.category || "other";
      if (!byCat.has(key)) {
        byCat.set(key, []);
        groups.push(key);
      }
      byCat.get(key).push(item);
    }
    root.innerHTML = groups
      .map((cat) => {
        const items = byCat.get(cat);
        const seen = items.filter((item) => isSeen(item.id)).length;
        return `
          <section class="category-block">
            <div class="category-head">
              <h2>${escapeHtml(categoryLabel(cat))}</h2>
              <span class="category-count">Seen ${seen} / ${items.length}</span>
            </div>
            <ul class="life-list">${items.map((item) => listRow(item, false)).join("")}</ul>
          </section>
        `;
      })
      .join("");
    bindImageFallbacks(root);
  }

  function renderPhotos(list) {
    const root = els.views.photos;
    if (!list.length) {
      root.innerHTML = `<p class="empty-state">Nothing matches these filters.</p>`;
      return;
    }
    const pages = Math.max(1, Math.ceil(list.length / PHOTO_PAGE_SIZE));
    if (state.photoPage >= pages) state.photoPage = pages - 1;
    if (state.photoPage < 0) state.photoPage = 0;
    const start = state.photoPage * PHOTO_PAGE_SIZE;
    const slice = list.slice(start, start + PHOTO_PAGE_SIZE);
    const cards = slice
      .map((item) => {
        const seenClass = isSeen(item.id) ? " is-seen" : "";
        return `
          <article class="photo-card${seenClass}">
            <a class="photo-link" href="#detail/${encodeURIComponent(item.id)}">
              ${imgTag(item, "full")}
            </a>
            <div class="photo-body">
              <div>
                <a href="#detail/${encodeURIComponent(item.id)}" class="common-name">${escapeHtml(item.commonName)}</a>
                <span class="scientific-name">${escapeHtml(item.scientificName || "")}</span>
                ${itemBadges(item)}
                <span class="id-hint">${escapeHtml(item.idHint || "")}</span>
              </div>
              ${maskButton(item)}
            </div>
          </article>
        `;
      })
      .join("");
    root.innerHTML = `
      <div class="photo-grid">${cards}</div>
      <div class="pager">
        <button type="button" data-page="prev" ${state.photoPage === 0 ? "disabled" : ""}>Previous</button>
        <span>${start + 1}–${start + slice.length} of ${list.length}</span>
        <button type="button" data-page="next" ${state.photoPage >= pages - 1 ? "disabled" : ""}>Next</button>
      </div>
    `;
    bindImageFallbacks(root);
  }

  function statusLabel(status) {
    const labels = {
      endemic: "Endemic",
      "native resident": "Native resident",
      migrant: "Migrant",
      introduced: "Introduced",
    };
    return labels[status] || status || "";
  }

  function itemBadges(item) {
    const bits = [];
    if (item.nationalBird) bits.push(`<span class="badge national">National bird</span>`);
    if (item.status) {
      const kind = item.status === "endemic" ? " endemic" : "";
      bits.push(`<span class="badge${kind}">${escapeHtml(statusLabel(item.status))}</span>`);
    }
    return bits.length ? `<span class="badge-row">${bits.join("")}</span>` : "";
  }

  function creditHtml(item) {
    if (!item.image) return "No photo yet. A reusable image has not been added.";
    const credit = item.credit || {};
    const artist = credit.artist || "Unknown photographer";
    const license = credit.license || "licence not recorded";
    const source = credit.source || "source not recorded";
    const url = credit.sourceUrl;
    const sourceBit = url
      ? `<a href="${escapeHtml(url)}" rel="noopener noreferrer">${escapeHtml(source)}</a>`
      : escapeHtml(source);
    return `Photo: ${escapeHtml(artist)} · ${escapeHtml(license)} · ${sourceBit}`;
  }

  function birdDetailFields(item) {
    if (state.guide !== "birds") return "";
    return `
      ${item.palauanName ? `<p class="palauan-name">Palauan name: ${escapeHtml(item.palauanName)}</p>` : ""}
      ${item.whereToSee ? `<p class="where-to-see"><strong>Where to see:</strong> ${escapeHtml(item.whereToSee)}</p>` : ""}
      ${item.note ? `<p class="item-note">${escapeHtml(item.note)}</p>` : ""}
    `;
  }

  function renderDetail(list) {
    const root = els.views.detail;
    ensureDetailId(list);
    if (!list.length || !state.detailId) {
      root.innerHTML = `<p class="empty-state">Nothing matches these filters.</p>`;
      return;
    }
    const index = list.findIndex((item) => item.id === state.detailId);
    const item = list[index];
    const date = state.seen[item.id] && state.seen[item.id].seenDate;
    root.innerHTML = `
      <article class="detail-card" data-detail-card>
        <div class="detail-photo">${imgTag(item, "full")}</div>
        <div class="detail-body">
          <div class="detail-top">
            <div>
              <p class="detail-kicker">${escapeHtml(item.categoryLabel || categoryLabel(item.category))}</p>
              <h2>${escapeHtml(item.commonName)}</h2>
              <p class="scientific-name">${escapeHtml(item.scientificName || "")}</p>
              ${itemBadges(item)}
            </div>
            ${maskButton(item)}
          </div>
          ${birdDetailFields(item)}
          <p class="id-hint">${escapeHtml(item.idHint || "No ID hint recorded.")}</p>
          ${date ? `<p class="seen-date">Seen ${escapeHtml(date)}</p>` : `<p class="seen-date">Not seen yet</p>`}
          <p class="credit">${creditHtml(item)}</p>
        </div>
      </article>
      <div class="detail-nav">
        <button type="button" data-detail="prev" ${index <= 0 ? "disabled" : ""}>Previous</button>
        <span>${index + 1} of ${list.length}</span>
        <button type="button" data-detail="next" ${index >= list.length - 1 ? "disabled" : ""}>Next</button>
      </div>
    `;
    bindImageFallbacks(root);
    writeHash();
  }

  function renderAbout() {
    const root = els.views.about;
    const cat = state.catalogue || {};
    const credits = state.items
      .map((item, i) => {
        const credit = item.credit || {};
        if (!item.image) {
          return `<li><strong>${escapeHtml(item.commonName)}</strong> (${escapeHtml(item.scientificName || "unlisted")}) — no photo yet</li>`;
        }
        const url = credit.sourceUrl
          ? `<a href="${escapeHtml(credit.sourceUrl)}" rel="noopener noreferrer">${escapeHtml(credit.source || "source")}</a>`
          : escapeHtml(credit.source || "source not recorded");
        return `<li><strong>${escapeHtml(item.commonName)}</strong> (${escapeHtml(item.scientificName || "unlisted")}) — ${escapeHtml(credit.artist || "uncredited")} — ${escapeHtml(credit.license || "licence not recorded")} — ${url}</li>`;
      })
      .join("");
    root.innerHTML = `
      <article class="about-card">
        <h2>About this checklist</h2>
        <p>${escapeHtml(cat.notes || "")}</p>
        <p>${escapeHtml(cat.region || "")}</p>
        <h3>How to use</h3>
        <p>Use the Reef life and Birds switch in the header. Tick the ${state.guide === "birds" ? "binoculars" : "snorkel mask"} when you spot a species. List view shows the whole catalogue. Photos shows three cards at a time. Detail shows one entry at a time, with the photo credit. Reef and bird ticks are stored separately in this browser until you export them.</p>
        <h3>Safety</h3>
        <p>${escapeHtml(cat.safety || "")}</p>
        <h3>Adding to the catalogue</h3>
        <p>This guide is loaded from <code>${escapeHtml(currentGuide().catalogueUrl)}</code>. Add an object to <code>items</code> and drop <code>${escapeHtml(currentGuide().imageDir)}/&lt;id&gt;.jpg</code> beside the other photos. A thumbnail at <code>${escapeHtml(currentGuide().imageDir)}/thumbs/&lt;id&gt;.jpg</code> is optional. Leave <code>image</code> empty if there is no photo yet.</p>
        <p>${state.guide === "reef" ? `<a href="palau-reef-life-checklist.pdf">Printable PDF checklist</a> · ` : ""}<a href="IMAGE-CREDITS.txt">Reef image credits</a> · <a href="IMAGE-CREDITS-birds.txt">Bird image credits</a> · <a href="palau.json">palau.json</a> · <a href="birds.json">birds.json</a></p>
        <h3>Photo credits</h3>
        <p>Photographs are used under the licence named for each file. CC BY and CC BY-SA require attribution. The full lists are in <a href="IMAGE-CREDITS.txt">IMAGE-CREDITS.txt</a> and <a href="IMAGE-CREDITS-birds.txt">IMAGE-CREDITS-birds.txt</a>.</p>
        <ol class="credit-list">${credits}</ol>
      </article>
    `;
  }

  function render() {
    const list = filteredItems();
    updateTotals();

    els.viewButtons.forEach((btn) => {
      const current = btn.dataset.view === state.view;
      if (current) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    els.guideButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.guide === state.guide ? "true" : "false");
    });

    const showFilters = state.view !== "about";
    els.filters.hidden = !showFilters;
    els.endemicsFilter.hidden = state.guide !== "birds" || !showFilters;
    els.endemicsFilter.setAttribute("aria-pressed", state.endemicsOnly ? "true" : "false");
    writeHash();

    Object.entries(els.views).forEach(([name, node]) => {
      node.hidden = name !== state.view;
    });

    if (render.lastView !== state.view) {
      window.scrollTo(0, 0);
      render.lastView = state.view;
    }

    if (state.view === "list") renderList(list);
    if (state.view === "photos") renderPhotos(list);
    if (state.view === "detail") renderDetail(list);
    if (state.view === "about") renderAbout();
  }

  function showToast(message) {
    els.toast.hidden = false;
    els.toast.textContent = message;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
      els.toast.hidden = true;
    }, 4200);
  }

  function downloadFile(filename, text, type) {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportRows() {
    return state.items.map((item) => ({
      id: item.id,
      commonName: item.commonName,
      scientificName: item.scientificName || "",
      category: item.category || "",
      seen: isSeen(item.id),
      seenDate: (state.seen[item.id] && state.seen[item.id].seenDate) || "",
    }));
  }

  function exportJson() {
    const payload = {
      guide: state.guide,
      catalogue: state.guide === "birds" ? "birds" : "palau",
      catalogueVersion: state.catalogue && state.catalogue.version,
      exportedAt: new Date().toISOString(),
      items: exportRows(),
    };
    downloadFile(`${currentGuide().exportPrefix}-${todayStamp()}.json`, JSON.stringify(payload, null, 2), "application/json");
    showToast(`Downloaded ${currentGuide().label} JSON checklist.`);
  }

  function csvEscape(value) {
    const text = String(value ?? "");
    if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  }

  function exportCsv() {
    const header = ["guide", "id", "commonName", "scientificName", "category", "seen", "seenDate"];
    const lines = [header.join(",")];
    for (const row of exportRows()) {
      lines.push(header.map((key) => csvEscape(key === "guide" ? state.guide : row[key])).join(","));
    }
    downloadFile(`${currentGuide().exportPrefix}-${todayStamp()}.csv`, lines.join("\n") + "\n", "text/csv");
    showToast(`Downloaded ${currentGuide().label} CSV checklist.`);
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            cell += '"';
            i += 1;
          } else {
            quoted = false;
          }
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        quoted = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else if (ch !== "\r") {
        cell += ch;
      }
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
  }

  function truthySeen(value) {
    if (value === true || value === 1) return true;
    const text = String(value ?? "").trim().toLowerCase();
    return text === "true" || text === "yes" || text === "1" || text === "seen";
  }

  function normaliseImportRecords(records) {
    const known = new Set(state.items.map((item) => item.id));
    const accepted = [];
    let unknown = 0;
    let invalid = 0;
    for (const record of records) {
      if (!record || typeof record !== "object") {
        invalid += 1;
        continue;
      }
      const id = String(record.id || "").trim();
      if (!id) {
        invalid += 1;
        continue;
      }
      if (!known.has(id)) {
        unknown += 1;
        continue;
      }
      accepted.push({
        id,
        seen: truthySeen(record.seen),
        seenDate: record.seenDate ? String(record.seenDate).trim() : "",
      });
    }
    return { accepted, unknown, invalid };
  }

  function recordsFromJson(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.items)) return data.items;
    if (data && data.seen && typeof data.seen === "object") {
      return Object.entries(data.seen).map(([id, value]) => {
        if (value === true) return { id, seen: true };
        if (value && typeof value === "object") return { id, seen: Boolean(value.seen), seenDate: value.seenDate };
        return { id, seen: Boolean(value) };
      });
    }
    throw new Error("JSON needs an items array, a list of rows, or a seen map.");
  }

  function recordsFromCsv(text) {
    const rows = parseCsv(text);
    if (!rows.length) throw new Error("CSV is empty.");
    const header = rows[0].map((h) => h.trim());
    const idIdx = header.indexOf("id");
    if (idIdx === -1) throw new Error("CSV needs an id column.");
    const seenIdx = header.indexOf("seen");
    const dateIdx = header.indexOf("seenDate");
    const guideIdx = header.indexOf("guide");
    const records = rows.slice(1).map((cols) => ({
      id: cols[idIdx],
      seen: seenIdx === -1 ? true : cols[seenIdx],
      seenDate: dateIdx === -1 ? "" : cols[dateIdx],
      guide: guideIdx === -1 ? "" : cols[guideIdx],
    }));
    records.guide = guideIdx === -1 ? "" : String(records.find((row) => row.guide)?.guide || "").trim();
    return records;
  }

  function normaliseGuideName(value) {
    const text = String(value || "").trim().toLowerCase();
    if (text === "birds" || text === "bird" || text === "palau-birds") return "birds";
    if (text === "reef" || text === "palau" || text === "reef-life") return "reef";
    return "";
  }

  function detectImportGuide(data, records, filename) {
    if (data && typeof data === "object" && !Array.isArray(data)) {
      const named = normaliseGuideName(data.guide || data.catalogue);
      if (named) return named;
    }
    if (records && records.guide) {
      const named = normaliseGuideName(records.guide);
      if (named) return named;
    }
    const name = String(filename || "").toLowerCase();
    if (name.includes("bird")) return "birds";
    return "";
  }

  async function onImportFile(file) {
    const text = await file.text();
    const name = (file.name || "").toLowerCase();
    let records;
    let data = null;
    try {
      if (name.endsWith(".csv") || (!name.endsWith(".json") && (text.trim().startsWith("id,") || text.trim().startsWith("guide,")))) {
        records = recordsFromCsv(text);
      } else {
        data = JSON.parse(text);
        records = recordsFromJson(data);
      }
    } catch (err) {
      showToast(`Could not read that file: ${err.message}`);
      return;
    }
    const fileGuide = detectImportGuide(data, records, name);
    const previousGuide = state.guide;
    if (fileGuide && fileGuide !== state.guide) {
      await switchGuide(fileGuide, { keepView: true });
    }
    const parsed = normaliseImportRecords(records);
    parsed.fileGuide = fileGuide;
    state.pendingImport = parsed;
    const guideNote = fileGuide
      ? `This file is a ${GUIDES[fileGuide].label} checklist. `
      : "";
    const switchNote = fileGuide && fileGuide !== previousGuide
      ? ` Switched to the ${GUIDES[fileGuide].label} guide so the ticks go to the matching checklist.`
      : "";
    els.importSummary.textContent =
      guideNote +
      `${parsed.accepted.length} known entries ready to import` +
      (parsed.unknown ? `, ${parsed.unknown} unknown ids ignored` : "") +
      (parsed.invalid ? `, ${parsed.invalid} rows skipped` : "") +
      "." +
      switchNote;
    els.importDialog.showModal();
  }

  function applyImport(mode) {
    const pending = state.pendingImport;
    if (!pending) return;
    if (mode === "replace") state.seen = {};
    let imported = 0;
    for (const row of pending.accepted) {
      if (row.seen) {
        setSeen(row.id, true, row.seenDate || undefined);
        imported += 1;
      } else if (mode === "replace" || mode === "merge") {
        setSeen(row.id, false);
      }
    }
    saveSeen();
    state.pendingImport = null;
    render();
    showToast(
      `Imported ${imported} seen ${imported === 1 ? "entry" : "entries"}` +
        (pending.unknown ? `; ignored ${pending.unknown} unknown` : "") +
        "."
    );
  }

  function validateCatalogue(data) {
    const warnings = [];
    if (!data || typeof data !== "object") {
      throw new Error(`${currentGuide().catalogueUrl} is not an object.`);
    }
    const categories = Array.isArray(data.categories)
      ? data.categories.filter((c) => c && c.id && c.label)
      : [];
    if (!Array.isArray(data.items)) {
      throw new Error(`${currentGuide().catalogueUrl} has no items array.`);
    }
    const seenIds = new Set();
    const items = [];
    data.items.forEach((raw, index) => {
      if (!raw || typeof raw !== "object") {
        warnings.push(`Item ${index + 1} is not an object and was skipped.`);
        return;
      }
      const id = typeof raw.id === "string" ? raw.id.trim() : "";
      const commonName = typeof raw.commonName === "string" ? raw.commonName.trim() : "";
      if (!id || !commonName) {
        warnings.push(`Item ${index + 1} is missing id or commonName and was skipped.`);
        return;
      }
      if (seenIds.has(id)) {
        warnings.push(`Duplicate id “${id}” was skipped.`);
        return;
      }
      seenIds.add(id);
      items.push({
        id,
        commonName,
        scientificName: raw.scientificName || "",
        category: raw.category || "other",
        categoryLabel: raw.categoryLabel || "",
        idHint: raw.idHint || "",
        image: typeof raw.image === "string" ? raw.image.trim() : `${currentGuide().imageDir}/${id}.jpg`,
        credit: raw.credit && typeof raw.credit === "object" ? raw.credit : {},
        palauanName: raw.palauanName || "",
        status: raw.status || "",
        whereToSee: raw.whereToSee || "",
        note: raw.note || "",
        nationalBird: Boolean(raw.nationalBird),
      });
    });
    return { catalogue: data, categories, items, warnings };
  }

  function fillCategoryFilter() {
    const current = els.categoryFilter.value || "all";
    els.categoryFilter.innerHTML =
      `<option value="all">All categories</option>` +
      state.categories
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`)
        .join("");
    els.categoryFilter.value = [...els.categoryFilter.options].some((o) => o.value === current)
      ? current
      : "all";
  }

  function moveDetail(step) {
    const list = filteredItems();
    ensureDetailId(list);
    const index = list.findIndex((item) => item.id === state.detailId);
    const next = list[index + step];
    if (!next) return;
    state.detailId = next.id;
    render();
  }

  function bindEvents() {
    window.addEventListener("hashchange", () => {
      const urlGuide = guideFromLocation();
      if (urlGuide !== state.guide) {
        switchGuide(urlGuide, { keepView: true });
        return;
      }
      parseHash();
      render();
    });

    window.addEventListener("popstate", () => {
      const urlGuide = guideFromLocation();
      if (urlGuide !== state.guide) {
        switchGuide(urlGuide, { keepView: true });
        return;
      }
      parseHash();
      render();
    });

    document.querySelectorAll('input[name="seen-filter"]').forEach((input) => {
      input.addEventListener("change", () => {
        if (input.checked) {
          state.seenFilter = input.value;
          state.photoPage = 0;
          render();
        }
      });
    });

    els.categoryFilter.addEventListener("change", () => {
      state.category = els.categoryFilter.value;
      state.photoPage = 0;
      render();
    });

    els.sortOrder.addEventListener("change", () => {
      state.sort = els.sortOrder.value;
      state.photoPage = 0;
      render();
    });

    els.endemicsFilter.addEventListener("click", () => {
      state.endemicsOnly = !state.endemicsOnly;
      state.photoPage = 0;
      render();
    });

    els.guideButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        switchGuide(btn.dataset.guide);
      });
    });

    els.search.addEventListener("input", () => {
      state.query = els.search.value;
      state.photoPage = 0;
      render();
    });

    document.body.addEventListener("click", (event) => {
      const toggle = event.target.closest("[data-toggle]");
      if (toggle) {
        const id = toggle.getAttribute("data-toggle");
        setSeen(id, !isSeen(id));
        render();
        return;
      }
      const pageBtn = event.target.closest("[data-page]");
      if (pageBtn) {
        state.photoPage += pageBtn.getAttribute("data-page") === "next" ? 1 : -1;
        render();
        return;
      }
      const detailBtn = event.target.closest("[data-detail]");
      if (detailBtn) {
        moveDetail(detailBtn.getAttribute("data-detail") === "next" ? 1 : -1);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (state.view !== "detail") return;
      if (event.target.matches("input, textarea, select")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        moveDetail(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        moveDetail(-1);
      }
    });

    let touchX = null;
    document.getElementById("main").addEventListener(
      "touchstart",
      (event) => {
        if (state.view !== "detail" && state.view !== "photos") return;
        touchX = event.changedTouches[0].clientX;
      },
      { passive: true }
    );
    document.getElementById("main").addEventListener(
      "touchend",
      (event) => {
        if (touchX == null) return;
        const dx = event.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) < 50) return;
        if (state.view === "detail") moveDetail(dx < 0 ? 1 : -1);
        if (state.view === "photos") {
          state.photoPage += dx < 0 ? 1 : -1;
          render();
        }
      },
      { passive: true }
    );

    els.exportJson.addEventListener("click", exportJson);
    els.exportCsv.addEventListener("click", exportCsv);
    els.importFile.addEventListener("change", () => {
      const file = els.importFile.files && els.importFile.files[0];
      els.importFile.value = "";
      if (file) onImportFile(file);
    });

    els.importDialog.addEventListener("close", () => {
      if (els.importDialog.returnValue === "apply") {
        const mode = (document.querySelector('input[name="import-mode"]:checked') || {}).value || "merge";
        applyImport(mode);
      } else {
        state.pendingImport = null;
      }
    });
  }

  function applyCatalogue(validated) {
    state.catalogue = validated.catalogue;
    state.categories = validated.categories;
    state.items = validated.items;
    state.warnings = validated.warnings;
    state.seen = loadSeen(currentGuide().storageKey);
    if (validated.catalogue.name) {
      els.title.textContent = validated.catalogue.name;
      document.title = validated.catalogue.name;
    }
    els.kicker.textContent = currentGuide().kicker;
    if (state.guide === "birds") {
      els.lede.textContent = `${validated.items.length} birds to look for around Palau. ${validated.catalogue.region || ""}`.trim();
    } else if (validated.catalogue.region) {
      els.lede.textContent = `${validated.items.length} fish, shellfish and other sea life to look for while snorkelling. ${validated.catalogue.region}.`;
    }
    if (validated.catalogue.safety) {
      els.safety.hidden = false;
      els.safety.textContent = validated.catalogue.safety;
    } else {
      els.safety.hidden = true;
    }
    fillCategoryFilter();
    if (validated.warnings.length) {
      els.validateStatus.hidden = false;
      els.validateStatus.textContent = `${validated.warnings.length} catalogue ${validated.warnings.length === 1 ? "entry was" : "entries were"} skipped. ${validated.warnings[0]}`;
    } else {
      els.validateStatus.hidden = true;
    }
  }

  async function loadCatalogue(guideId) {
    if (state.catalogues[guideId]) return state.catalogues[guideId];
    const guide = GUIDES[guideId];
    const response = await fetch(guide.catalogueUrl);
    if (!response.ok) throw new Error(`Could not load ${guide.catalogueUrl} (${response.status}).`);
    const data = await response.json();
    const previous = state.guide;
    state.guide = guideId;
    const validated = validateCatalogue(data);
    state.guide = previous;
    state.catalogues[guideId] = validated;
    return validated;
  }

  async function switchGuide(guideId, options) {
    const next = GUIDES[guideId] ? guideId : "reef";
    if (next === state.guide && state.items.length) {
      parseHash();
      render();
      return;
    }
    els.loadStatus.textContent = `Loading the ${GUIDES[next].label} guide…`;
    try {
      const validated = await loadCatalogue(next);
      state.guide = next;
      localStorage.setItem(GUIDE_STORAGE_KEY, next);
      state.category = "all";
      state.endemicsOnly = false;
      state.query = "";
      state.photoPage = 0;
      state.detailId = null;
      if (els.search) els.search.value = "";
      if (els.categoryFilter) els.categoryFilter.value = "all";
      applyCatalogue(validated);
      if (!options || !options.keepView) {
        state.view = "list";
      } else {
        parseHash();
      }
      els.loadStatus.textContent = "";
      render();
    } catch (err) {
      els.loadStatus.textContent = err.message || "Could not load the catalogue.";
    }
  }

  async function init() {
    bindEvents();
    state.guide = guideFromLocation();
    parseHash();
    els.loadStatus.textContent = "Loading the Palau catalogue…";
    try {
      const validated = await loadCatalogue(state.guide);
      applyCatalogue(validated);
      localStorage.setItem(GUIDE_STORAGE_KEY, state.guide);
      els.loadStatus.textContent = "";
      render();
    } catch (err) {
      els.loadStatus.textContent = err.message || "Could not load the catalogue.";
    }
  }

  init();
})();
