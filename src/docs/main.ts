import { marked } from "marked";
import { pages, syncedAt, type DocPage } from "./manifest";
import { zhTitles } from "./zh";
import "./docs.css";

const ORIGIN = "https://docs.caveman.so";
const SOURCE_URL = `${ORIGIN}/caveman`;

const loaders = import.meta.glob("./content/*.md", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

const zhLoaders = import.meta.glob("./content-zh/*.md", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

const GROUP_LABELS: Record<string, string> = {
  "Get Started": "入门",
  "Skills & Agents": "技能与智能体",
  "Proxy & Engine": "代理与引擎",
  "Build on Caveman": "基于 Caveman 构建",
  Reference: "参考",
};

const groups = [...new Set(pages.map((page) => page.group))];

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app not found");

app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <a class="brand" href="index.html"><span class="rock">🪨</span> caveman <span class="tag">文档</span></a>
      <button class="menu-button" id="menu-button" aria-expanded="false" aria-controls="sidebar">目录</button>
      <nav class="toplinks">
        <a href="index.html">落地页</a>
        <a href="https://github.com/bbylw/caveman-cn" target="_blank" rel="noopener">汉化仓库</a>
        <a href="https://github.com/JuliusBrussee/caveman" target="_blank" rel="noopener">上游 GitHub</a>
      </nav>
    </header>
    <div class="layout">
      <aside class="sidebar" id="sidebar">
        <div class="search">
          <input id="search" type="search" placeholder="搜索文档…" autocomplete="off" aria-label="搜索文档">
        </div>
        <nav id="nav"></nav>
        <div class="sidebar-foot">
          同步自 <a href="${SOURCE_URL}" target="_blank" rel="noopener">docs.caveman.so/caveman</a><br>
          正文为简体中文译文 · ${syncedAt}
        </div>
      </aside>
      <div class="content-wrap">
        <main class="article" id="article" aria-live="polite"></main>
        <aside class="toc" id="toc"></aside>
      </div>
    </div>
  </div>
`;

const navEl = document.querySelector<HTMLElement>("#nav")!;
const article = document.querySelector<HTMLElement>("#article")!;
const tocEl = document.querySelector<HTMLElement>("#toc")!;
const searchInput = document.querySelector<HTMLInputElement>("#search")!;
const sidebar = document.querySelector<HTMLElement>("#sidebar")!;
const menuButton = document.querySelector<HTMLButtonElement>("#menu-button")!;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function groupLabel(group: string) {
  return GROUP_LABELS[group] ?? group;
}

function pageTitle(page: DocPage) {
  return zhTitles[page.file] ?? page.title;
}

function pageHref(page: DocPage) {
  return page.slug ? `#/${page.slug}` : "#/";
}

function currentSlug() {
  const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  return raw.replace(/\/+$/, "");
}

function matches(page: DocPage, query: string) {
  const haystack =
    `${pageTitle(page)} ${page.title} ${page.description} ${page.slug} ${groupLabel(page.group)}`.toLowerCase();
  return haystack.includes(query);
}

let activeSlug = "";

function renderNav(query = "") {
  const needle = query.trim().toLowerCase();
  const blocks: string[] = [];

  for (const group of groups) {
    const items = pages.filter(
      (page) => page.group === group && (!needle || matches(page, needle)),
    );
    if (!items.length) continue;

    const links = items
      .map((page) => {
        const active = page.slug === activeSlug ? " active" : "";
        return `<a class="nav-item${active}" href="${pageHref(page)}">${escapeHtml(pageTitle(page))}</a>`;
      })
      .join("");

    blocks.push(`<div class="nav-group"><h2>${escapeHtml(groupLabel(group))}</h2>${links}</div>`);
  }

  navEl.innerHTML = blocks.join("") || '<p class="sidebar-foot">没有匹配的页面。</p>';
}

function slugifyHeading(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "") || "section"
  );
}

function renderToc() {
  const headings = [...article.querySelectorAll<HTMLElement>("h2, h3")];
  if (!headings.length) {
    tocEl.innerHTML = "";
    return;
  }

  const used = new Map<string, number>();
  const links = headings.map((heading) => {
    const base = slugifyHeading(heading.textContent ?? "");
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    const id = seen ? `${base}-${seen}` : base;
    heading.id = id;
    const depth = heading.tagName === "H3" ? ' class="depth-3"' : "";
    return `<a href="#${id}" data-anchor="${id}"${depth}>${escapeHtml(heading.textContent ?? "")}</a>`;
  });

  tocEl.innerHTML = `<h2>本页目录</h2>${links.join("")}`;

  tocEl.querySelectorAll<HTMLAnchorElement>("a[data-anchor]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const id = link.dataset.anchor;
      if (!id) return;
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function decorateArticle(page: DocPage) {
  for (const anchor of article.querySelectorAll<HTMLAnchorElement>("a")) {
    const href = anchor.getAttribute("href");
    if (!href) continue;

    if (href === "/caveman" || href.startsWith("/caveman/") || href.startsWith("/caveman#")) {
      const rest = href.slice("/caveman".length).replace(/^\//, "");
      anchor.setAttribute("href", rest ? `#/${rest}` : "#/");
    } else if (href === "/index" || href.startsWith("/index/")) {
      anchor.href = `${ORIGIN}/`;
      anchor.target = "_blank";
      anchor.rel = "noopener";
    } else if (href.startsWith("#")) {
      anchor.addEventListener("click", (event) => {
        event.preventDefault();
        document
          .getElementById(href.slice(1))
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else if (/^https?:\/\//.test(href)) {
      anchor.target = "_blank";
      anchor.rel = "noopener";
    }
  }

  for (const table of article.querySelectorAll("table")) {
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    table.replaceWith(wrap);
    wrap.append(table);
  }

  for (const pre of article.querySelectorAll<HTMLPreElement>("pre")) {
    const button = document.createElement("button");
    button.className = "copy-button";
    button.type = "button";
    button.textContent = "复制";
    button.addEventListener("click", async () => {
      const text = pre.querySelector("code")?.textContent ?? pre.textContent ?? "";
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = "已复制";
        setTimeout(() => {
          button.textContent = "复制";
        }, 1400);
      } catch {
        button.textContent = "复制失败";
      }
    });
    pre.append(button);
  }

  const notice = document.createElement("div");
  notice.className = "notice";
  notice.innerHTML = `<span>本文为官方英文文档的中文译文。</span><a href="${SOURCE_URL}${page.slug ? `/${page.slug}` : ""}" target="_blank" rel="noopener">阅读英文原文 ↗</a>`;
  article.prepend(notice);
}

function renderPager(page: DocPage) {
  const index = pages.indexOf(page);
  const previous = index > 0 ? pages[index - 1] : undefined;
  const next = index >= 0 && index < pages.length - 1 ? pages[index + 1] : undefined;

  const pager = document.createElement("nav");
  pager.className = "pager";

  pager.innerHTML = `
    ${
      previous
        ? `<a href="${pageHref(previous)}"><span class="dir">← 上一页</span><span class="name">${escapeHtml(pageTitle(previous))}</span></a>`
        : "<span></span>"
    }
    ${
      next
        ? `<a class="next" href="${pageHref(next)}"><span class="dir">下一页 →</span><span class="name">${escapeHtml(pageTitle(next))}</span></a>`
        : "<span></span>"
    }
  `;
  article.append(pager);

  const foot = document.createElement("div");
  foot.className = "page-foot";
  foot.innerHTML = `<span>更新于 ${escapeHtml(page.updated.slice(0, 10) || "未知")}</span><span>Caveman 文档 · 中文镜像</span>`;
  article.append(foot);
}

let renderToken = 0;

async function renderRoute() {
  const token = ++renderToken;
  const slug = currentSlug();
  const page = pages.find((entry) => entry.slug === slug) ?? pages[0];
  if (!page) {
    article.innerHTML =
      '<p class="empty">文档尚未同步，请运行 <code>bun run sync:docs</code>。</p>';
    return;
  }

  activeSlug = page.slug;
  renderNav(searchInput.value);
  article.innerHTML = '<p class="empty">加载中…</p>';
  document.title = `${pageTitle(page)} · Caveman 文档`;

  const load = zhLoaders[`./content-zh/${page.file}.md`] ?? loaders[`./content/${page.file}.md`];
  if (!load) {
    article.innerHTML = `<p class="empty">缺少内容文件：${escapeHtml(page.file)}.md</p>`;
    return;
  }

  const markdown = await load();
  if (token !== renderToken) return;

  article.innerHTML = marked.parse(markdown, { async: false }) as string;
  decorateArticle(page);
  renderToc();
  renderPager(page);

  sitebarClose();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function sitebarClose() {
  sidebar.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}

menuButton.addEventListener("click", () => {
  const open = sidebar.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});

searchInput.addEventListener("input", () => renderNav(searchInput.value));
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    searchInput.value = "";
    renderNav();
  }
});

window.addEventListener("hashchange", () => {
  void renderRoute();
});

renderNav();
void renderRoute();
