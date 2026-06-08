import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourcePath = path.join(root, "vibecoding_book_draft.md");
const outputPath = path.join(root, "index.html");
const markdown = fs.readFileSync(sourcePath, "utf8");

const imageMap = new Map([
  ["들어가며", ["assets/project-roadmap.png", "AI와 함께 웹앱을 기획하고 완성하는 학습 여정"]],
  ["Chapter 0-1. 개발 전 준비: 내 프로젝트를 작게 자르는 법", ["assets/mvp-planning.png", "큰 아이디어를 작은 MVP로 줄이는 장면"]],
  ["Chapter 4. 기술 스택 지도: 무엇을 언제 쓰나", ["assets/stack-layers.png", "웹앱 기술 스택을 층으로 쌓아 이해하는 장면"]],
  ["Chapter 5. 웹앱은 어떻게 움직일까?", ["assets/webapp-restaurant.png", "웹앱 구조를 식당 비유로 설명한 장면"]],
  ["Chapter 6-1. 좋은 UI는 예쁜 화면이 아니라 헷갈리지 않는 화면", ["assets/ui-clarity.png", "복잡한 화면과 명확한 화면을 비교한 장면"]],
  ["Chapter 13-1. 테스트와 검증: 진짜 되는지 확인하는 법", ["assets/testing-routine.png", "앱을 다양한 상황에서 테스트하는 장면"]],
  ["Chapter 14. Git과 GitHub: 되돌릴 수 있어야 안전하다", ["assets/safety-ops.png", "Git 저장점과 개발 안전장치를 정리한 장면"]],
  ["부록 F. 실패 상황별 응급처치 카드", ["assets/first-aid-cards.png", "개발 문제를 응급처치 카드로 정리하는 장면"]],
]);

const skipHeroHeadings = new Set([
  "AI 개발자를 지휘하는 힘",
  "AI를 지휘하는 힘",
  "고등학생을 위한 바이브코딩",
  "비개발자를 위한 바이브코딩",
  "AI와 함께 웹앱을 기획하고, 만들고, 검증하는 법",
]);

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function inline(text) {
  let value = escapeHtml(text);
  value = value.replace(/`([^`]+)`/g, "<code>$1</code>");
  value = value.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  value = value.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return value;
}

function slugify(text, index) {
  return `section-${index}`;
}

function isTableStart(lines, i) {
  return (
    lines[i]?.trim().startsWith("|") &&
    lines[i + 1]?.trim().startsWith("|") &&
    /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(lines[i + 1].trim())
  );
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function renderTable(rows) {
  const head = splitTableRow(rows[0]);
  const body = rows.slice(2).map(splitTableRow);
  return `<div class="table-wrap"><table><thead><tr>${head
    .map((cell) => `<th>${inline(cell)}</th>`)
    .join("")}</tr></thead><tbody>${body
    .map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div>`;
}

function renderCodeBlock(lang, body) {
  return `<pre><code class="language-${escapeHtml(lang)}">${escapeHtml(body.replace(/\n$/, ""))}</code></pre>`;
}

function renderImageForHeading(title) {
  const image = imageMap.get(title);
  if (!image) return "";
  return `<figure class="wide-image"><img src="${image[0]}" alt="${image[1]}" /><figcaption>${image[1]}</figcaption></figure>`;
}

function parseMarkdown(md) {
  const lines = md.split(/\r?\n/);
  const toc = [];
  const sections = [];
  let current = null;
  let sectionIndex = 0;
  let i = 0;

  function ensureSection() {
    if (!current) {
      sectionIndex += 1;
      current = { id: `intro-${sectionIndex}`, level: 2, title: "읽기", html: [] };
      sections.push(current);
    }
  }

  function startSection(level, title) {
    sectionIndex += 1;
    const id = slugify(title, sectionIndex);
    current = { id, level, title, html: [] };
    sections.push(current);
    toc.push({ id, level, title });
    current.html.push(`<p class="section-kicker">${level === 1 ? "Part" : "Chapter"}</p>`);
    current.html.push(`<h2>${inline(title)}</h2>`);
    current.html.push(renderImageForHeading(title));
  }

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const title = heading[2].trim();
      if (skipHeroHeadings.has(title)) {
        i += 1;
        continue;
      }
      if (level <= 2) {
        startSection(level, title);
      } else {
        ensureSection();
        current.html.push(`<h3>${inline(title)}</h3>`);
        current.html.push(renderImageForHeading(title));
      }
      i += 1;
      continue;
    }

    if (line === "---") {
      i += 1;
      continue;
    }

    if (line.startsWith("```")) {
      ensureSection();
      const lang = line.replace(/^```/, "").trim();
      i += 1;
      const body = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1;
      current.html.push(renderCodeBlock(lang, body.join("\n")));
      continue;
    }

    if (isTableStart(lines, i)) {
      ensureSection();
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(lines[i]);
        i += 1;
      }
      current.html.push(renderTable(rows));
      continue;
    }

    if (line.startsWith(">")) {
      ensureSection();
      const quote = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quote.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      current.html.push(`<blockquote>${quote.map(inline).join("<br />")}</blockquote>`);
      continue;
    }

    if (/^- /.test(line)) {
      ensureSection();
      const items = [];
      while (i < lines.length && /^- /.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^- /, ""));
        i += 1;
      }
      current.html.push(`<ul>${items.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`);
      continue;
    }

    if (/^\d+\. /.test(line)) {
      ensureSection();
      const items = [];
      while (i < lines.length && /^\d+\. /.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\. /, ""));
        i += 1;
      }
      current.html.push(`<ol>${items.map((item) => `<li>${inline(item)}</li>`).join("")}</ol>`);
      continue;
    }

    ensureSection();
    const paragraph = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      lines[i].trim() !== "---" &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !/^- /.test(lines[i].trim()) &&
      !/^\d+\. /.test(lines[i].trim()) &&
      !isTableStart(lines, i)
    ) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    current.html.push(`<p>${inline(paragraph.join(" "))}</p>`);
  }

  return { toc, sections };
}

const { toc, sections } = parseMarkdown(markdown);

const tocHtml = toc
  .filter((item) => item.level <= 2)
  .map((item) => `<a class="toc-level-${item.level}" href="#${item.id}">${inline(item.title)}</a>`)
  .join("\n");

const sectionHtml = sections
  .map(
    (section) =>
      `<section class="chapter ${section.level === 1 ? "part-section" : "chapter-section"}" id="${section.id}">\n${section.html.join("\n")}\n</section>`
  )
  .join("\n\n");

const html = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>AI를 지휘하는 힘 | 비개발자를 위한 바이브코딩</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <div class="progress" aria-hidden="true"><span id="progressBar"></span></div>

    <header class="book-hero" id="top">
      <nav class="topbar" aria-label="상단 메뉴">
        <a class="brand" href="#top">비개발자를 위한 바이브코딩</a>
        <div class="top-actions" aria-label="읽기 설정">
          <button type="button" data-font="down" aria-label="글자 작게">A-</button>
          <button type="button" data-font="up" aria-label="글자 크게">A+</button>
          <button type="button" id="themeToggle" aria-label="읽기 모드 전환">어둡게</button>
        </div>
      </nav>

      <div class="hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">반응형 웹 도서</p>
          <h1>AI를 지휘하는 힘</h1>
          <p class="lead">코드를 전부 외우는 책이 아니라, AI와 함께 웹앱을 기획하고 만들고 검증하는 법을 배우는 비개발자용 개발 문해력 도서.</p>
          <div class="hero-meta" aria-label="책의 핵심 흐름">
            <span>기획</span>
            <span>구조 이해</span>
            <span>AI 개발 지시</span>
            <span>검증과 배포</span>
          </div>
        </div>
        <figure class="hero-figure">
          <img src="assets/project-roadmap.png" alt="퀴즈 앱에서 최종 서비스 기획까지 이어지는 프로젝트 로드맵 삽화" />
        </figure>
      </div>
    </header>

    <div class="book-shell">
      <aside class="toc" aria-label="목차">
        <p class="toc-title">목차</p>
        ${tocHtml}
      </aside>

      <main class="book" id="content">
        ${sectionHtml}
      </main>
    </div>

    <a class="to-top" href="#top" aria-label="맨 위로 이동">↑</a>
    <script src="script.js"></script>
  </body>
</html>
`;

fs.writeFileSync(outputPath, html);
console.log(`Built ${path.relative(root, outputPath)} from ${path.relative(root, sourcePath)}`);
