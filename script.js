(function () {
  const root = document.documentElement;
  const body = document.body;
  const progressBar = document.getElementById("progressBar");
  const themeToggle = document.getElementById("themeToggle");
  const tocLinks = Array.from(document.querySelectorAll(".toc a"));
  const sections = tocLinks
    .map((link) => document.getElementById(decodeURIComponent(link.getAttribute("href").slice(1))))
    .filter(Boolean);

  let scale = Number(localStorage.getItem("readerScale") || "1");
  scale = Math.min(1.18, Math.max(0.92, scale));
  root.style.setProperty("--reader-scale", String(scale));

  const savedTheme = localStorage.getItem("readerTheme");
  if (savedTheme === "dark") {
    body.classList.add("dark");
    themeToggle.textContent = "밝게";
  }

  document.querySelectorAll("[data-font]").forEach((button) => {
    button.addEventListener("click", () => {
      const direction = button.dataset.font === "up" ? 0.04 : -0.04;
      scale = Math.min(1.18, Math.max(0.92, scale + direction));
      root.style.setProperty("--reader-scale", String(scale));
      localStorage.setItem("readerScale", String(scale));
    });
  });

  themeToggle.addEventListener("click", () => {
    body.classList.toggle("dark");
    const dark = body.classList.contains("dark");
    themeToggle.textContent = dark ? "밝게" : "어둡게";
    localStorage.setItem("readerTheme", dark ? "dark" : "light");
  });

  function updateProgress() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - window.innerHeight;
    const progress = height > 0 ? (scrollTop / height) * 100 : 0;
    progressBar.style.width = `${Math.max(0, Math.min(100, progress))}%`;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) return;

      tocLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`);
      });
    },
    { rootMargin: "-20% 0px -58% 0px", threshold: [0.08, 0.18, 0.32] }
  );

  // 미니 활동을 웹도서 안에서 직접 적어 볼 수 있는 입력 영역으로 만든다.
  function setupActivities() {
    const headings = Array.from(document.querySelectorAll(".chapter h3"));
    headings.forEach((heading) => {
      if (heading.textContent.trim() !== "미니 활동") return;

      const section = heading.closest("section.chapter");
      const key = `activity:${section ? section.id : heading.textContent}`;

      // 안내 문단 다음, 다음 제목 직전까지를 활동 영역으로 본다.
      let last = heading;
      let node = heading.nextElementSibling;
      while (node && node.tagName !== "H2" && node.tagName !== "H3") {
        last = node;
        node = node.nextElementSibling;
      }

      const workspace = document.createElement("div");
      workspace.className = "activity-workspace";

      const head = document.createElement("div");
      head.className = "aw-head";
      head.innerHTML = '<span class="aw-title">✏️ 직접 해 보기</span>';

      const textarea = document.createElement("textarea");
      textarea.className = "aw-input";
      textarea.rows = 4;
      textarea.placeholder = "여기에 직접 적어 보세요. 작성한 내용은 이 브라우저에 자동 저장됩니다.";
      textarea.value = localStorage.getItem(key) || "";

      const foot = document.createElement("div");
      foot.className = "aw-foot";
      const status = document.createElement("span");
      status.className = "aw-status";
      status.textContent = textarea.value ? "저장됨" : "";
      const clear = document.createElement("button");
      clear.type = "button";
      clear.className = "aw-clear";
      clear.textContent = "지우기";
      foot.append(status, clear);

      const autoGrow = () => {
        textarea.style.height = "auto";
        textarea.style.height = `${textarea.scrollHeight}px`;
      };

      let timer;
      textarea.addEventListener("input", () => {
        status.textContent = "작성 중…";
        autoGrow();
        clearTimeout(timer);
        timer = setTimeout(() => {
          localStorage.setItem(key, textarea.value);
          status.textContent = "저장됨";
        }, 400);
      });

      clear.addEventListener("click", () => {
        if (textarea.value && !window.confirm("작성한 내용을 지울까요?")) return;
        textarea.value = "";
        localStorage.removeItem(key);
        status.textContent = "";
        autoGrow();
        textarea.focus();
      });

      workspace.append(head, textarea, foot);
      last.after(workspace);
      autoGrow();
    });
  }

  setupActivities();

  sections.forEach((section) => observer.observe(section));
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("load", () => {
    if (!window.location.hash) return;
    const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (target) target.scrollIntoView({ block: "start" });
  });
  updateProgress();
})();
