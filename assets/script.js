const owner = "mrkey7";
const repository = "tbi3pi";
const branch = "main";
const infoMapUrl = `https://raw.githubusercontent.com/${owner}/${repository}/${branch}/assets/info.json`;
const rawBase = `https://raw.githubusercontent.com/${owner}/${repository}/${branch}/assets/`;

const fileList = document.getElementById("fileList");
const homeView = document.getElementById("homeView");
const content = document.getElementById("content");
const menuToggle = document.getElementById("menuToggle");
const menuPanel = document.getElementById("menuPanel");
let infoMap = {};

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

  if (updateUrl && window.location.hash) {
    history.pushState({}, "", window.location.pathname + window.location.search);
  }
}

async function loadMarkdownFile(id, updateUrl = true) {
  const file = infoMap[id];
  if (!file) {
    showHome(false);
    return;
  }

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

    if (updateUrl && window.location.hash !== "#" + id) {
      history.pushState({}, "", window.location.pathname + window.location.search + "#" + id);
    }
  } catch (error) {
    console.error("Gagal memuat file Markdown:", error);
  }
}

function renderFileList() {
  fileList.replaceChildren();

  Object.entries(infoMap).forEach(([id, file]) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#" + encodeURIComponent(id);
    link.textContent = file;
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      loadMarkdownFile(id);
    });
    item.appendChild(link);
    fileList.appendChild(item);
  });
}

async function loadInfoMap() {
  try {
    const response = await fetch(infoMapUrl);
    if (!response.ok) throw new Error("HTTP " + response.status);
    infoMap = await response.json();
    renderFileList();

    const requestedId = decodeURIComponent(window.location.hash.slice(1));
    if (requestedId) await loadMarkdownFile(requestedId, false);
  } catch (error) {
    console.error("Gagal membaca pemetaan info.json:", error);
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
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (id) loadMarkdownFile(id, false);
  else showHome(false);
});
window.addEventListener("hashchange", () => {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (id) loadMarkdownFile(id, false);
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
loadInfoMap();