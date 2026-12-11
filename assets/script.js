const owner = "mrkey7";
const repository = "tbi3pi";
const branch = "main";
const assetsApi = `https://api.github.com/repos/${owner}/${repository}/contents/assets?ref=${branch}`;
const rawBase = `https://raw.githubusercontent.com/${owner}/${repository}/${branch}/assets/`;

const fileList = document.getElementById("fileList");
const homeView = document.getElementById("homeView");
const content = document.getElementById("content");
const menuToggle = document.getElementById("menuToggle");
const menuPanel = document.getElementById("menuPanel");

function closeMenu() {
  menuPanel.hidden = true;
  menuToggle.setAttribute("aria-expanded", "false");
}

function showHome(updateUrl = true) {
  content.hidden = true;
  homeView.hidden = false;
  content.replaceChildren();
  document.title = "Info dan Pemberitahuan";
  closeMenu();

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.delete("info");
    history.pushState({}, "", url.pathname + url.search + url.hash);
  }
}

async function loadMarkdownFile(file, updateUrl = true) {
  try {
    const response = await fetch(rawBase + encodeURIComponent(file));
    if (!response.ok) throw new Error("HTTP " + response.status);

    const markdown = await response.text();
    content.innerHTML = marked.parse(markdown, { breaks: false });
    homeView.hidden = true;
    content.hidden = false;
    document.title = file.replace(/\\.md$/i, "");
    closeMenu();
    window.scrollTo(0, 0);

    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("info", file);
      history.pushState({}, "", url.pathname + url.search + url.hash);
    }
  } catch (error) {
    console.error("Gagal memuat file Markdown:", error);
  }
}

async function loadFileList() {
  try {
    const response = await fetch(assetsApi);
    if (!response.ok) throw new Error("HTTP " + response.status);

    const files = await response.json();
    const markdownFiles = files
      .filter(file => file.type === "file" && file.name.toLowerCase().endsWith(".md"))
      .sort((a, b) => a.name.localeCompare(b.name, "id"));

    fileList.replaceChildren();
    markdownFiles.forEach(file => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      const targetUrl = new URL(window.location.href);
      targetUrl.searchParams.set("info", file.name);
      link.href = targetUrl.pathname + targetUrl.search + targetUrl.hash;
      link.textContent = file.name;
      link.addEventListener("click", event => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        loadMarkdownFile(file.name);
      });
      item.appendChild(link);
      fileList.appendChild(item);
    });

    const requestedFile = new URLSearchParams(window.location.search).get("info");
    if (requestedFile && markdownFiles.some(file => file.name === requestedFile)) {
      await loadMarkdownFile(requestedFile, false);
    }
  } catch (error) {
    console.error("Gagal membaca daftar file Markdown:", error);
  }
}

menuToggle.addEventListener("click", () => {
  const open = menuPanel.hidden;
  menuPanel.hidden = !open;
  menuToggle.setAttribute("aria-expanded", String(open));
});
document.getElementById("homeButton").addEventListener("click", () => showHome());
document.addEventListener("click", event => {
  if (!event.target.closest(".floating-menu")) closeMenu();
});
window.addEventListener("popstate", () => {
  const requestedFile = new URLSearchParams(window.location.search).get("info");
  if (requestedFile) loadMarkdownFile(requestedFile, false);
  else showHome(false);
});

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll("[data-theme-choice]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme));
  });
  try { localStorage.setItem("edaran-theme", theme); } catch (_) {}
}
document.querySelectorAll("[data-theme-choice]").forEach(button => {
  button.addEventListener("click", () => setTheme(button.dataset.themeChoice));
});

const fontSize = document.getElementById("fontSize");
const fontValue = document.getElementById("fontValue");
function setFontSize(size) {
  content.style.setProperty("--content-font-size", size + "px");
  fontValue.value = size + " px";
  fontValue.textContent = size + " px";
  try { localStorage.setItem("edaran-font-size", size); } catch (_) {}
}
fontSize.addEventListener("input", () => setFontSize(fontSize.value));

try {
  const theme = localStorage.getItem("edaran-theme");
  const size = localStorage.getItem("edaran-font-size");
  if (["system", "light", "dark"].includes(theme)) setTheme(theme);
  if (size && Number(size) >= 13 && Number(size) <= 26) fontSize.value = size;
} catch (_) {}
setFontSize(fontSize.value);
loadFileList();