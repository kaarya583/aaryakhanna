/**
 * Project archive index (projects.html).
 * Legacy hash links (projects.html#<slug>) are redirected immediately in projects.html
 * and also handled here for any newly added slugs in content.json.
 */

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : String(s);
  return d.innerHTML;
}

function projectHref(p) {
  return `./project.html?slug=${encodeURIComponent(p.slug || "")}`;
}

function renderFeaturedCard(p) {
  const href = projectHref(p);
  const thumb = p.thumbnail
    ? `<a class="featured-thumb-link" href="${esc(href)}">
         <img class="featured-thumb" src="${esc(p.thumbnail)}" alt="${esc(p.thumbnailAlt || p.title)}" loading="lazy" />
       </a>`
    : "";
  const tags = (p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("");
  const repo =
    p.links?.repo && String(p.links.repo).trim()
      ? `<a class="project-repo-link" href="${esc(p.links.repo)}" target="_blank" rel="noopener noreferrer">GitHub</a>`
      : "";

  return `
    <article class="featured-card">
      ${thumb}
      <div class="featured-body">
        ${p.kind ? `<p class="project-kind">${esc(p.kind)}</p>` : ""}
        <h2 class="featured-title"><a href="${esc(href)}">${esc(p.title)}</a></h2>
        ${p.question ? `<p class="project-question">${esc(p.question)}</p>` : ""}
        ${p.approach ? `<p class="project-approach">${esc(p.approach)}</p>` : ""}
        ${p.finding ? `<p class="project-finding"><span class="project-finding-label">Finding</span>${esc(p.finding)}</p>` : ""}
        <div class="project-card-foot">
          ${tags ? `<div class="tech">${tags}</div>` : ""}
          <div class="project-actions">
            <a class="project-case-link" href="${esc(href)}">Read case study →</a>
            ${repo}
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderAdditionalCard(p) {
  const href = projectHref(p);
  const tags = (p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("");
  const repo =
    p.links?.repo && String(p.links.repo).trim()
      ? `<a class="project-repo-link" href="${esc(p.links.repo)}" target="_blank" rel="noopener noreferrer">GitHub</a>`
      : "";

  return `
    <article class="additional-card">
      ${p.kind ? `<p class="project-kind">${esc(p.kind)}</p>` : ""}
      <h3 class="additional-title"><a href="${esc(href)}">${esc(p.title)}</a></h3>
      ${p.question ? `<p class="project-question">${esc(p.question)}</p>` : ""}
      ${p.approach ? `<p class="project-approach">${esc(p.approach)}</p>` : ""}
      <div class="project-card-foot">
        ${tags ? `<div class="tech">${tags}</div>` : ""}
        <div class="project-actions">
          <a class="project-case-link" href="${esc(href)}">Read case study →</a>
          ${repo}
        </div>
      </div>
    </article>
  `;
}

async function init() {
  const featEl = document.getElementById("archive-featured");
  const addEl = document.getElementById("archive-additional");
  if (!featEl || !addEl) return;

  try {
    const res = await fetch("./content.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const projects = Array.isArray(data.projects) ? data.projects : [];
    const hash = window.location.hash
      ? decodeURIComponent(window.location.hash.slice(1)).trim()
      : "";
    if (hash && projects.some((p) => p.slug === hash)) {
      window.location.replace(`./project.html?slug=${encodeURIComponent(hash)}`);
      return;
    }

    const name = data.name || "Aarya Khanna";
    const siteName = document.getElementById("site-name");
    const footerName = document.getElementById("footer-name");
    if (siteName) siteName.textContent = name;
    if (footerName) footerName.textContent = name;

    featEl.innerHTML = projects
      .filter((p) => p.featured)
      .map(renderFeaturedCard)
      .join("");
    addEl.innerHTML = projects
      .filter((p) => !p.featured)
      .map(renderAdditionalCard)
      .join("");
  } catch (e) {
    featEl.innerHTML = `<p class="load-error">Could not load <code>content.json</code>. <a href="./index.html">Return to homepage</a>.</p>`;
    console.error(e);
  }
}

init();
