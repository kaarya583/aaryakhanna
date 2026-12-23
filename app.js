/**
 * Homepage enhancer — hydrates from content.json and wires interactive topic filtering.
 * Essential homepage content already exists as static HTML in index.html for resilience.
 */

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : String(s);
  return d.innerHTML;
}

function getTopics(p) {
  if (Array.isArray(p.topics) && p.topics.length) return p.topics;
  if (Array.isArray(p.tags) && p.tags.length) return p.tags;
  return [];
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
  const kind = p.kind ? `<p class="project-kind">${esc(p.kind)}</p>` : "";
  const question = p.question
    ? `<p class="project-question">${esc(p.question)}</p>`
    : "";
  const approach = p.approach
    ? `<p class="project-approach">${esc(p.approach)}</p>`
    : "";
  const finding = p.finding
    ? `<p class="project-finding"><span class="project-finding-label">Finding</span>${esc(p.finding)}</p>`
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
        ${kind}
        <h3 class="featured-title"><a href="${esc(href)}">${esc(p.title)}</a></h3>
        ${question}
        ${approach}
        ${finding}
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
  const kind = p.kind ? `<p class="project-kind">${esc(p.kind)}</p>` : "";
  const question = p.question
    ? `<p class="project-question">${esc(p.question)}</p>`
    : "";
  const approach = p.approach
    ? `<p class="project-approach">${esc(p.approach)}</p>`
    : "";
  const finding = p.finding
    ? `<p class="project-finding"><span class="project-finding-label">Note</span>${esc(p.finding)}</p>`
    : "";
  const tags = (p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("");
  const repo =
    p.links?.repo && String(p.links.repo).trim()
      ? `<a class="project-repo-link" href="${esc(p.links.repo)}" target="_blank" rel="noopener noreferrer">GitHub</a>`
      : "";

  return `
    <article class="additional-card">
      ${kind}
      <h4 class="additional-title"><a href="${esc(href)}">${esc(p.title)}</a></h4>
      ${question}
      ${approach}
      ${finding}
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

function setupProjects(projects) {
  const filterEl = document.getElementById("project-filters");
  const featuredEl = document.getElementById("featured-projects");
  const additionalEl = document.getElementById("additional-projects");
  const additionalHeading = document.getElementById("additional-heading");
  if (!featuredEl || !additionalEl) return;

  const seen = new Set();
  const topics = [];
  projects.forEach((p) => {
    getTopics(p).forEach((t) => {
      if (!seen.has(t)) {
        seen.add(t);
        topics.push(t);
      }
    });
  });

  let active = "All";

  function render() {
    const filtered =
      active === "All"
        ? projects
        : projects.filter((p) => getTopics(p).includes(active));

    const featured = filtered.filter((p) => p.featured);
    const additional = filtered.filter((p) => !p.featured);

    if (filterEl) {
      filterEl.innerHTML = ["All", ...topics]
        .map((label) => {
          const isOn = label === active;
          const count =
            label === "All"
              ? projects.length
              : projects.filter((p) => getTopics(p).includes(label)).length;
          return `<button type="button" class="filter-pill${isOn ? " is-active" : ""}" data-filter="${esc(label)}" aria-pressed="${isOn ? "true" : "false"}">${esc(label)} <span class="filter-count">${count}</span></button>`;
        })
        .join("");
    }

    featuredEl.innerHTML = featured.map(renderFeaturedCard).join("");
    featuredEl.hidden = featured.length === 0;

    additionalEl.innerHTML = additional.map(renderAdditionalCard).join("");
    const hasAdditional = additional.length > 0;
    additionalEl.hidden = !hasAdditional;
    if (additionalHeading) {
      additionalHeading.hidden = !hasAdditional;
      additionalHeading.textContent =
        featured.length > 0 ? "Additional projects" : "Matching projects";
    }
  }

  if (filterEl) {
    filterEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      active = btn.getAttribute("data-filter") || "All";
      render();
    });
  }

  render();
}

function renderNotes(notes) {
  const introEl = document.getElementById("notes-intro");
  const gridEl = document.getElementById("notes-grid");
  if (!gridEl || !notes) return;

  if (introEl && notes.intro) introEl.textContent = notes.intro;

  const items = Array.isArray(notes.items) ? notes.items : [];
  gridEl.innerHTML = items
    .map((item) => {
      const titleHtml =
        item.url && String(item.url).trim()
          ? `<a href="${esc(item.url)}">${esc(item.title)}</a>`
          : esc(item.title);
      return `
        <article class="note-card">
          ${item.theme ? `<span class="note-theme">${esc(item.theme)}</span>` : ""}
          <h3 class="note-title">${titleHtml}</h3>
          ${item.summary ? `<p class="note-summary">${esc(item.summary)}</p>` : ""}
          ${item.status ? `<span class="note-status">${esc(item.status)}</span>` : ""}
        </article>
      `;
    })
    .join("");
}

function renderBriefExperience(items) {
  const el = document.getElementById("experience-brief");
  if (!el || !Array.isArray(items) || !items.length) return;
  el.innerHTML = items
    .map(
      (job) => `
      <article class="exp-brief-card">
        <h3 class="exp-brief-org">${esc(job.organization || "")}</h3>
        ${job.role ? `<p class="exp-brief-role">${esc(job.role)}</p>` : ""}
        <p class="exp-brief-text">${esc(job.summary || "")}</p>
      </article>
    `
    )
    .join("");
}

function applyContent(data) {
  const name = data.name || "Aarya Khanna";
  const siteName = document.getElementById("site-name");
  const heroName = document.getElementById("hero-name");
  const footerName = document.getElementById("footer-name");
  if (siteName) siteName.textContent = name;
  if (heroName) heroName.textContent = name;
  if (footerName) footerName.textContent = name;

  const sub = document.getElementById("hero-subtitle");
  if (sub && data.heroSubtitle) sub.textContent = data.heroSubtitle;

  const loc = document.getElementById("hero-location");
  if (loc && data.heroLocation) loc.textContent = data.heroLocation;

  const q = document.getElementById("hero-question");
  if (q && data.about?.question) q.textContent = data.about.question;

  const cvHref = data.cvUrl || "./Resume_Aarya_Khanna.pdf";
  ["nav-cv", "hero-cv"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.setAttribute("href", cvHref);
  });

  if (data.contact) {
    const gh = document.getElementById("hero-github");
    const li = document.getElementById("hero-linkedin");
    const em = document.getElementById("hero-email");
    if (gh && data.contact.github) gh.href = data.contact.github;
    if (li && data.contact.linkedin) li.href = data.contact.linkedin;
    if (em && data.contact.email) em.href = `mailto:${data.contact.email}`;

    const footerLinks = document.getElementById("footer-links");
    if (footerLinks) {
      const links = [];
      if (data.contact.email) {
        links.push(`<a href="mailto:${esc(data.contact.email)}">${esc(data.contact.email)}</a>`);
      }
      if (data.contact.github) {
        links.push(`<a href="${esc(data.contact.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>`);
      }
      if (data.contact.linkedin) {
        links.push(`<a href="${esc(data.contact.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`);
      }
      links.push(`<a href="${esc(cvHref)}" target="_blank" rel="noopener noreferrer">CV</a>`);
      footerLinks.innerHTML = links.join("");
    }
  }

  const aboutBody = document.getElementById("about-body");
  if (aboutBody && Array.isArray(data.about?.paragraphs)) {
    aboutBody.innerHTML = data.about.paragraphs
      .map((p) => `<p>${esc(p)}</p>`)
      .join("");
  }

  const toolsEl = document.getElementById("about-tools");
  if (toolsEl && data.about?.toolsSummary) {
    toolsEl.innerHTML = `<strong>Tools</strong> ${esc(data.about.toolsSummary)}`;
  }

  setupProjects(data.projects || []);
  renderNotes(data.notes);
  renderBriefExperience(data.experience);
}

async function init() {
  try {
    const res = await fetch("./content.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    applyContent(data);
  } catch (e) {
    const err = document.getElementById("load-error");
    if (err) err.hidden = false;
    console.error("Dynamic content load failed; static HTML fallback active:", e);
  }
}

init();
