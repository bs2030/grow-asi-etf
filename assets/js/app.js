/* Grow ASI ETF — Client-side portfolio table renderer & navigation helper.
   Loads holdings dynamically from data/portfolio.json so quarterly updates
   only require replacing that single JSON file. */

(function () {
  "use strict";

  // Mobile navigation toggle
  var navBtn = document.querySelector(".nav-toggle");
  var siteNav = document.querySelector(".site-nav");
  if (navBtn && siteNav) {
    navBtn.addEventListener("click", function () {
      var isOpen = siteNav.classList.toggle("open");
      navBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Portfolio table renderer (only runs on pages with #portfolio-table)
  var tableEl = document.getElementById("portfolio-table");
  if (!tableEl) return;

  var lang = document.documentElement.lang === "en" ? "en" : "uk";
  var dataUrl = tableEl.getAttribute("data-source") || "data/portfolio.json";
  var tbody = tableEl.querySelector("tbody");
  var tfoot = tableEl.querySelector("tfoot");
  var searchInput = document.getElementById("filter-search");
  var countrySelect = document.getElementById("filter-country");
  var asOfEls = document.querySelectorAll("[data-portfolio-asof]");
  var countEls = document.querySelectorAll("[data-portfolio-count]");
  var nextReviewEls = document.querySelectorAll("[data-portfolio-next-review]");

  var strings = {
    uk: {
      noData: "немає даних",
      exception: "виняток",
      total: "Разом",
      positions: "позицій",
      showing: "Показано",
      of: "з",
      loadError: "Не вдалося завантажити data/portfolio.json. Перевірте файл або відкрийте сайт через HTTP-сервер."
    },
    en: {
      noData: "N/A",
      exception: "exception",
      total: "Total",
      positions: "positions",
      showing: "Showing",
      of: "of",
      loadError: "Failed to load data/portfolio.json. Please verify the file or serve the site over HTTP."
    }
  };
  var t = strings[lang];

  function fmtNum(val, decimals) {
    if (val === null || val === undefined) return t.noData;
    var fixed = Number(val).toFixed(decimals);
    return lang === "uk" ? fixed.replace(".", ",") : fixed;
  }

  function fmtWeight(val) {
    if (val === null || val === undefined) return t.noData;
    var num = Number(val);
    var str = Number.isInteger(num) ? String(num) : num.toFixed(1);
    if (lang === "uk") str = str.replace(".", ",");
    return str + "%";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var allHoldings = [];
  var maxWeight = 10.5;

  function renderRows(list) {
    tbody.innerHTML = "";
    var totalWeight = 0;

    list.forEach(function (item) {
      var w = Number(item.weight) || 0;
      totalWeight += w;

      var tr = document.createElement("tr");
      if (item.exception) tr.className = "is-exception";

      var metaParts = [];
      if (item.ticker) metaParts.push(item.ticker);
      if (item.exchange) metaParts.push(item.exchange);

      var noteText = lang === "uk" ? item.noteUk : item.noteEn;
      var exceptionBadge = item.exception
        ? '<span class="tag-exception" title="' + escapeHtml(noteText || "") + '">' + escapeHtml(t.exception) + "</span>"
        : "";

      var barPct = Math.min(100, Math.round((w / maxWeight) * 100));

      tr.innerHTML =
        '<td class="num">' + escapeHtml(item.rank) + "</td>" +
        '<td class="company-cell">' +
          '<span class="company-name">' + escapeHtml(item.company) + "</span>" +
          (metaParts.length ? '<span class="company-meta">' + escapeHtml(metaParts.join(" · ")) + "</span>" : "") +
          (exceptionBadge ? "<div>" + exceptionBadge + "</div>" : "") +
        "</td>" +
        '<td class="num">' + escapeHtml(fmtNum(item.purity, 0)) + "</td>" +
        '<td class="num">' + escapeHtml(item.potential === null ? t.noData : fmtNum(item.potential, 1) + "×") + "</td>" +
        '<td class="num">' + escapeHtml(fmtNum(item.irreplaceability, 0)) + "</td>" +
        '<td class="num"><strong>' + escapeHtml(fmtNum(item.score, 1)) + "</strong></td>" +
        '<td class="num">' +
          '<div class="weight-bar-wrap">' +
            '<span class="weight-bar" aria-hidden="true"><span class="weight-bar-fill" style="width:' + barPct + '%"></span></span>' +
            "<strong>" + escapeHtml(fmtWeight(w)) + "</strong>" +
          "</div>" +
        "</td>";

      tbody.appendChild(tr);
    });

    var roundedTotal = Math.round(totalWeight * 10) / 10;
    var countLabel =
      list.length === allHoldings.length
        ? t.total + " (" + list.length + " " + t.positions + ")"
        : t.showing + " " + list.length + " " + t.of + " " + allHoldings.length;

    tfoot.innerHTML =
      "<tr>" +
        '<td colspan="6">' + escapeHtml(countLabel) + "</td>" +
        '<td class="num">' + escapeHtml(fmtWeight(roundedTotal)) + "</td>" +
      "</tr>";
  }

  function applyFilters() {
    var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    var country = countrySelect ? countrySelect.value : "";

    var filtered = allHoldings.filter(function (item) {
      if (country && item.country !== country) return false;
      if (q) {
        var hay = (
          (item.company || "") + " " +
          (item.ticker || "") + " " +
          (item.exchange || "")
        ).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    renderRows(filtered);
  }

  fetch(dataUrl, { cache: "no-cache" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      allHoldings = Array.isArray(data.holdings) ? data.holdings : [];
      maxWeight = allHoldings.reduce(function (m, h) {
        return Math.max(m, Number(h.weight) || 0);
      }, 1);

      if (data.meta) {
        var asOf = lang === "uk" ? data.meta.asOfDateUk : data.meta.asOfDateEn;
        var nextRev = lang === "uk" ? data.meta.nextReviewDateUk : data.meta.nextReviewDateEn;
        asOfEls.forEach(function (el) { if (asOf) el.textContent = asOf; });
        nextReviewEls.forEach(function (el) { if (nextRev) el.textContent = nextRev; });
      }
      countEls.forEach(function (el) { el.textContent = String(allHoldings.length); });

      renderRows(allHoldings);

      if (searchInput) searchInput.addEventListener("input", applyFilters);
      if (countrySelect) countrySelect.addEventListener("change", applyFilters);
    })
    .catch(function (err) {
      tbody.innerHTML =
        '<tr><td colspan="7"><div class="json-error">' +
        escapeHtml(t.loadError) + " (" + escapeHtml(err.message) + ")" +
        "</div></td></tr>";
    });
})();
