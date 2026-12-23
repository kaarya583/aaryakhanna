/**
 * Individual project case study renderer (project.html?slug=<slug>).
 * Uses content.json as single source of truth, renders KaTeX equations,
 * supports framed scientific figures with click-to-expand lightbox, and
 * provides clear navigation back to homepage and neighboring case studies.
 */

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : String(s);
  return d.innerHTML;
}

function renderTex(tex, displayMode) {
  if (typeof window.katex !== "undefined") {
    try {
      return window.katex.renderToString(tex, {
        displayMode: Boolean(displayMode),
        throwOnError: false,
        strict: "ignore",
      });
    } catch (err) {
      console.warn("KaTeX render warning:", err);
    }
  }
  return `<code>${esc(tex)}</code>`;
}

function renderInlineMath(text) {
  const raw = String(text == null ? "" : text);
  if (!raw.includes("$")) return esc(raw);
  const parts = raw.split(/(\$[^$]+\$)/g);
  return parts
    .map((part) => {
      if (part.length > 2 && part.startsWith("$") && part.endsWith("$")) {
        const tex = part.slice(1, -1);
        return `<span class="katex-inline-span">${renderTex(tex, false)}</span>`;
      }
      return esc(part);
    })
    .join("");
}

function renderRichContent(item) {
  if (item && typeof item === "object" && Array.isArray(item.segments)) {
    return item.segments
      .map((seg) => {
        if (seg.latex) {
          const isDisplay = Boolean(seg.display);
          const html = renderTex(seg.latex, isDisplay);
          return isDisplay
            ? `<div class="katex-display-wrap">${html}</div>`
            : `<span class="katex-inline-span">${html}</span>`;
        }
        return renderInlineMath(seg.text || "");
      })
      .join("");
  }
  return renderInlineMath(item);
}

function renderParagraphs(paragraphs) {
  if (!Array.isArray(paragraphs) || !paragraphs.length) return "";
  return `<div class="case-prose">${paragraphs
    .map((p) => `<p>${renderRichContent(p)}</p>`)
    .join("")}</div>`;
}

function renderBullets(bullets) {
  if (!Array.isArray(bullets) || !bullets.length) return "";
  return `<ul class="case-bullets">${bullets
    .map((b) => `<li>${renderRichContent(b)}</li>`)
    .join("")}</ul>`;
}

function renderEquations(equations) {
  if (!Array.isArray(equations) || !equations.length) return "";
  return equations
    .map((eq) => {
      const tex = typeof eq === "string" ? eq : eq.tex || "";
      const display = typeof eq === "string" ? true : eq.display !== false;
      if (!tex) return "";
      if (display) {
        return `<div class="katex-display-wrap">${renderTex(tex, true)}</div>`;
      }
      return `<p class="case-prose"><span class="katex-inline-span">${renderTex(tex, false)}</span></p>`;
    })
    .join("");
}

function renderFigures(figures, layout) {
  if (!Array.isArray(figures) || !figures.length) return "";
  const twoCol =
    layout === "two-column" || (layout !== "single" && figures.length >= 2);
  const cls = twoCol ? "case-figures two-column" : "case-figures";
  const items = figures
    .map((f) => {
      const src = esc(f.src || "");
      const alt = esc(f.alt || f.caption || "Project figure");
      const cap = f.caption ? `<figcaption>${renderInlineMath(f.caption)}</figcaption>` : "";
      return `
        <figure class="project-figure">
          <div class="project-figure-frame">
            <img
              class="project-figure-img"
              src="${src}"
              alt="${alt}"
              loading="lazy"
              tabindex="0"
              role="button"
              data-lightbox-src="${src}"
              data-lightbox-alt="${alt}"
              data-lightbox-caption="${esc(f.caption || f.alt || "")}"
            />
          </div>
          ${cap}
          <p class="figure-zoom-hint">Click figure to expand</p>
        </figure>
      `;
    })
    .join("");
  return `<div class="${cls}">${items}</div>`;
}

function renderExamples(examples) {
  if (!Array.isArray(examples) || !examples.length) return "";
  return examples
    .map(
      (ex) => `
      <div class="project-text-example">
        ${ex.title ? `<p class="project-example-title">${esc(ex.title)}</p>` : ""}
        <pre class="project-text-output">${esc(ex.text || "")}</pre>
      </div>
    `
    )
    .join("");
}

function renderSection(section) {
  const title = section.title
    ? `<h2 class="case-section-h">${esc(section.title)}</h2>`
    : "";
  const paragraphs = renderParagraphs(section.paragraphs);
  const bullets = renderBullets(section.bullets);
  const body = section.bulletsFirst ? bullets + paragraphs : paragraphs + bullets;
  const equations = renderEquations(section.equations);
  const figures = renderFigures(section.figures, section.figuresLayout);
  const examples = renderExamples(section.examples);

  return `
    <section class="case-section">
      ${title}
      ${body}
      ${equations}
      ${figures}
      ${examples}
    </section>
  `;
}

function renderResources(resources, repoUrl) {
  const list = Array.isArray(resources) ? [...resources] : [];
  if (repoUrl && !list.some((r) => r.url === repoUrl)) {
    list.unshift({ label: "GitHub Repository", url: repoUrl });
  }
  if (!list.length) return "";

  const items = list
    .map((r) => {
      if (r.url && String(r.url).trim()) {
        return `<li><a class="btn btn-ghost" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label || r.url)} →</a></li>`;
      }
      return `<li class="muted">${esc(r.label || "")}</li>`;
    })
    .join("");

  return `
    <section class="case-resources" aria-labelledby="resources-heading">
      <h2 class="case-section-h" id="resources-heading">Resources &amp; Code</h2>
      <ul class="case-resource-list">${items}</ul>
    </section>
  `;
}

function renderPager(projects, idx) {
  const prev = idx > 0 ? projects[idx - 1] : null;
  const next = idx < projects.length - 1 ? projects[idx + 1] : null;
  if (!prev && !next) return "";

  const prevHtml = prev
    ? `<a href="./project.html?slug=${encodeURIComponent(prev.slug)}">
         <span class="case-pager-dir">← Previous project</span>
         <span class="case-pager-title">${esc(prev.title)}</span>
       </a>`
    : "<span></span>";

  const nextHtml = next
    ? `<a href="./project.html?slug=${encodeURIComponent(next.slug)}" style="text-align:right;">
         <span class="case-pager-dir">Next project →</span>
         <span class="case-pager-title">${esc(next.title)}</span>
       </a>`
    : "<span></span>";

  return `<nav class="case-pager" aria-label="Adjacent projects">${prevHtml}${nextHtml}</nav>`;
}

function wireLightbox() {
  const box = document.getElementById("figure-lightbox");
  const img = document.getElementById("lightbox-img");
  const cap = document.getElementById("lightbox-caption");
  if (!box || !img || !cap) return;

  let lastTrigger = null;

  function openBox(el) {
    lastTrigger = el;
    img.src = el.getAttribute("data-lightbox-src") || el.getAttribute("src") || "";
    img.alt = el.getAttribute("data-lightbox-alt") || el.getAttribute("alt") || "";
    cap.textContent = el.getAttribute("data-lightbox-caption") || "";
    box.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = box.querySelector(".lightbox-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeBox() {
    if (box.hidden) return;
    box.hidden = true;
    document.body.style.overflow = "";
    img.removeAttribute("src");
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-lightbox-src]");
    if (trigger) {
      openBox(trigger);
      return;
    }
    if (e.target.closest("[data-lightbox-close]")) {
      closeBox();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeBox();
      return;
    }
    if (
      (e.key === "Enter" || e.key === " ") &&
      document.activeElement &&
      document.activeElement.hasAttribute("data-lightbox-src")
    ) {
      e.preventDefault();
      openBox(document.activeElement);
    }
  });
}

function renderNotFound(root, projects, requestedSlug) {
  const list = (projects || [])
    .map(
      (p) =>
        `<li><a href="./project.html?slug=${encodeURIComponent(p.slug)}">${esc(p.title)}</a> — ${esc(p.kind || "")}</li>`
    )
    .join("");
  root.innerHTML = `
    <header class="case-header">
      <h1 class="case-title">Project not found</h1>
      <p class="case-summary">
        ${requestedSlug ? `No case study matched <code>${esc(requestedSlug)}</code>.` : "No project was specified in the URL."}
        Choose one of the available case studies below.
      </p>
    </header>
    <ul class="case-bullets">${list}</ul>
  `;
}

function getRequestedSlug() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("slug");
  if (q) return q.trim();
  if (window.location.hash) return decodeURIComponent(window.location.hash.slice(1)).trim();
  return "";
}

function updateSiteChrome(data) {
  const name = data.name || "Aarya Khanna";
  const siteName = document.getElementById("site-name");
  const footerName = document.getElementById("footer-name");
  if (siteName) siteName.textContent = name;
  if (footerName) footerName.textContent = name;

  const cvHref = data.cvUrl || "./Resume_Aarya_Khanna.pdf";
  const navCv = document.getElementById("nav-cv");
  if (navCv) navCv.setAttribute("href", cvHref);

  const footerLinks = document.getElementById("footer-links");
  if (footerLinks && data.contact) {
    const links = [`<a href="./index.html#projects">All projects</a>`];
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

async function init() {
  const root = document.getElementById("case-root");
  if (!root) return;

  wireLightbox();

  try {
    const res = await fetch("./content.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    updateSiteChrome(data);

    const projects = Array.isArray(data.projects) ? data.projects : [];
    const slug = getRequestedSlug();
    const idx = projects.findIndex((p) => p.slug === slug);

    if (idx === -1) {
      document.title = `Projects — ${data.name || "Aarya Khanna"}`;
      renderNotFound(root, projects, slug);
      return;
    }

    const p = projects[idx];
    const det = p.detail || {};

    document.title = `${p.title} — ${data.name || "Aarya Khanna"}`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && (det.summary || p.question)) {
      metaDesc.setAttribute("content", det.summary || p.question);
    }

    const metaItems =
      Array.isArray(det.meta) && det.meta.length
        ? det.meta
        : [p.kind, p.status, typeof det.meta === "string" ? det.meta : ""].filter(Boolean);

    const tags = (p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("");
    const repoBtn =
      p.links?.repo && String(p.links.repo).trim()
        ? `<a class="btn btn-primary" href="${esc(p.links.repo)}" target="_blank" rel="noopener noreferrer">View GitHub repository →</a>`
        : "";

    const sectionsHtml = (det.sections || []).map(renderSection).join("");
    const resourcesHtml = renderResources(det.resources, p.links?.repo);
    const pagerHtml = renderPager(projects, idx);

    root.innerHTML = `
      <article>
        <header class="case-header">
          <h1 class="case-title">${esc(p.title)}</h1>
          ${metaItems.length ? `<p class="case-meta">${metaItems.map((m) => `<span>${esc(m)}</span>`).join('<span aria-hidden="true">·</span>')}</p>` : ""}
          ${det.summary ? `<p class="case-summary">${renderInlineMath(det.summary)}</p>` : ""}
          ${tags ? `<div class="tech">${tags}</div>` : ""}
          ${repoBtn ? `<div class="case-header-actions">${repoBtn}</div>` : ""}
        </header>
        ${sectionsHtml}
        ${resourcesHtml}
        ${pagerHtml}
      </article>
    `;
  } catch (e) {
    root.innerHTML = `
      <p class="load-error">
        Could not load case study data (<code>content.json</code>).
        <a href="./index.html#projects">Return to the homepage</a>.
      </p>
    `;
    console.error(e);
  }
}

init();
