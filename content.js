(() => {
  if (window.__rkSmartGPTV2Loaded) {
    window.dispatchEvent(new CustomEvent("rk-smart-gpt-open", { detail: { mode: window.__rkSmartGPTRequestedMode || "chat" } }));
    return;
  }
  window.__rkSmartGPTV2Loaded = true;

  const MODES = {
    chat: { title: "AI Chat", hint: "Ask a question or explore an idea.", placeholder: "Ask anything..." },
    caption: { title: "Caption Writer", hint: "Create natural, story-driven social content.", placeholder: "Describe your project, problem, solution and audience..." },
    programming: { title: "Programming", hint: "Build an app or improve existing code.", placeholder: "Describe the app or paste your existing code..." },
    testing: { title: "Testing & Logic Score", hint: "Review code quality, logic and possible issues.", placeholder: "Paste code or describe the logic to analyze..." }
  };

  const ICON = `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="rkgrad" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8b5cf6"/><stop offset="1" stop-color="#22c7ee"/></linearGradient></defs><path fill="url(#rkgrad)" d="M5 7h13v13L31 7h12L27 23l16 18H27L17 29v12H5V7z"/><path fill="#fff" d="M17 18h8l-8 8z"/></svg>`;
  let host = null;
  let shadow = null;
  let panel = null;
  let activeMode = "chat";
  let minimized = false;
  let dragState = null;
  let recent = [];

  const css = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .rk-shell {
      position: fixed; z-index: 2147483647; right: 22px; bottom: 22px;
      width: 410px; height: 610px; max-width: calc(100vw - 24px);
      max-height: calc(100vh - 24px); display:flex; flex-direction:column;
      color:#171827; background:#fff; border:1px solid #e7e8f0; border-radius:20px;
      overflow:hidden; box-shadow:0 24px 80px rgba(17,24,50,.25);
      font: 14px/1.45 Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
      transform-origin: bottom right; animation: rk-enter .24s cubic-bezier(.2,.8,.2,1);
    }
    @keyframes rk-enter { from { opacity:0; transform:translateY(14px) scale(.97); } to { opacity:1; transform:translateY(0) scale(1); } }
    @keyframes rk-pulse { 0%,100% { box-shadow:0 0 0 0 rgba(117,82,255,.0); } 50% { box-shadow:0 0 0 5px rgba(117,82,255,.12); } }
    @keyframes rk-spin { to { transform:rotate(360deg); } }
    .rk-head { height:62px; flex:0 0 62px; display:flex; align-items:center; justify-content:space-between;
      padding:0 15px; color:#fff; background:#11182d; cursor:move; user-select:none; }
    .rk-brand { display:flex; align-items:center; gap:10px; font-size:14px; font-weight:750; letter-spacing:-.2px; }
    .rk-logo { width:31px;height:31px;display:grid;place-items:center;border-radius:10px;background:#fff;overflow:hidden; }
    .rk-logo svg { width:28px;height:28px; }
    .rk-head-actions { display:flex;gap:6px; }
    .rk-head-btn { width:30px;height:30px;border:0;border-radius:9px;background:#27314b;color:#fff;font-size:17px;cursor:pointer;transition:background .16s,transform .16s; }
    .rk-head-btn:hover { background:#3b4869;transform:translateY(-1px); }
    .rk-tabs { display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:11px 12px;border-bottom:1px solid #edf0f5;background:#fff; }
    .rk-tab { border:1px solid transparent;background:#f7f8fb;color:#62697c;border-radius:10px;padding:8px 3px;font-size:11px;font-weight:650;cursor:pointer;transition:all .16s; }
    .rk-tab:hover { background:#f0edff;color:#5b3bd6;transform:translateY(-1px); }
    .rk-tab.active { background:#eeeaff;color:#5b3bd6;border-color:#d8ceff; }
    .rk-content { display:flex;flex-direction:column;gap:11px;padding:16px;flex:1;min-height:0; }
    .rk-title { margin:0;font-size:19px;line-height:1.2;letter-spacing:-.5px;font-weight:760;color:#191b2a; }
    .rk-hint { margin-top:-6px;font-size:12px;color:#7a8091; }
    .rk-options { display:flex;gap:8px; }
    .rk-select { min-width:0;max-width:50%;border:1px solid #e2e5ed;border-radius:10px;padding:9px 10px;background:#fff;color:#363c50;font:12px inherit;outline:none; }
    .rk-input { width:100%;min-height:145px;max-height:230px;resize:vertical;border:1px solid #e1e4ed;border-radius:13px;padding:12px 13px;color:#202337;background:#fff;font:13px/1.55 inherit;outline:none;transition:border .16s,box-shadow .16s; }
    .rk-input:focus { border-color:#8b72f4;box-shadow:0 0 0 3px rgba(117,82,255,.10); }
    .rk-actions { display:flex;gap:8px;align-items:center; }
    .rk-primary,.rk-secondary { border-radius:10px;padding:10px 13px;font:650 12px inherit;cursor:pointer;transition:transform .16s,filter .16s,box-shadow .16s; }
    .rk-primary { border:0;color:#fff;background:linear-gradient(110deg,#7048f5,#5140df);box-shadow:0 5px 14px rgba(93,67,224,.2); }
    .rk-primary:hover { transform:translateY(-1px);filter:brightness(1.05);box-shadow:0 8px 18px rgba(93,67,224,.25); }
    .rk-secondary { border:1px solid #e2e5ed;background:#fff;color:#4d5367; }
    .rk-secondary:hover { background:#f7f7fb;transform:translateY(-1px); }
    .rk-output { flex:1;min-height:75px;overflow:auto;border:1px solid #eceef4;border-radius:12px;background:#fafaff;padding:12px;color:#535a6e;font-size:12px;white-space:pre-wrap; }
    .rk-output.empty { color:#8a90a0; }
    .rk-foot { padding:10px 15px;border-top:1px solid #edf0f5;color:#969bab;font-size:10px;display:flex;justify-content:space-between; }
    .rk-status { display:inline-flex;align-items:center;gap:5px; }
    .rk-dot { width:6px;height:6px;border-radius:50%;background:#21b879; }
    .rk-minimized { height:62px !important; }
    .rk-minimized .rk-tabs,.rk-minimized .rk-content,.rk-minimized .rk-foot { display:none; }
    .rk-toast { position:absolute;left:50%;bottom:55px;transform:translateX(-50%);padding:8px 12px;border-radius:9px;background:#20243a;color:#fff;font-size:11px;box-shadow:0 5px 20px #0002;animation:rk-enter .18s ease; }
    @media(max-width:520px) { .rk-shell { right:8px;bottom:8px;width:calc(100vw - 16px);height:min(78vh,610px); } }
    @media(prefers-reduced-motion:reduce) { *,*::before,*::after { animation:none !important;transition:none !important; } }
  `;

  function ensureRoot() {
    if (host && host.isConnected) return;
    host = document.createElement("div");
    host.id = "rk-smart-gpt-root";
    document.documentElement.appendChild(host);
    shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = css;
    shadow.appendChild(style);
    panel = document.createElement("section");
    panel.className = "rk-shell";
    shadow.appendChild(panel);
  }

  function make(tag, attrs = {}, text = "") {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k,v]) => {
      if (k === "class") el.className = v;
      else if (k === "value") el.value = v;
      else el.setAttribute(k, v);
    });
    if (text) el.textContent = text;
    return el;
  }

  function optionSelect(id, options) {
    const s = make("select", { class:"rk-select", id });
    options.forEach(value => s.appendChild(make("option", { value }, value)));
    return s;
  }

  function showToast(message) {
    const old = shadow.querySelector(".rk-toast");
    if (old) old.remove();
    const toast = make("div", { class:"rk-toast" }, message);
    panel.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  }

  async function loadRecent() {
    try {
      const data = await chrome.storage.local.get(["rkSmartRecent"]);
      recent = Array.isArray(data.rkSmartRecent) ? data.rkSmartRecent : [];
    } catch (_) { recent = []; }
  }

  async function saveRequest(item) {
    recent.unshift(item);
    recent = recent.slice(0, 50);
    try { await chrome.storage.local.set({ rkSmartRecent: recent }); } catch (_) {}
  }

  function render(mode) {
    ensureRoot();
    activeMode = MODES[mode] ? mode : "chat";
    minimized = false;
    panel.className = "rk-shell";
    panel.innerHTML = "";

    const header = make("header", { class:"rk-head" });
    const brand = make("div", { class:"rk-brand" });
    const logo = make("span", { class:"rk-logo" });
    logo.innerHTML = ICON;
    brand.append(logo, make("span", {}, "RK Smart GPT"));
    const headActions = make("div", { class:"rk-head-actions" });
    const minBtn = make("button", { class:"rk-head-btn", title:"Minimize" }, "−");
    const closeBtn = make("button", { class:"rk-head-btn", title:"Close" }, "×");
    headActions.append(minBtn, closeBtn);
    header.append(brand, headActions);
    panel.appendChild(header);

    const tabs = make("nav", { class:"rk-tabs" });
    Object.entries(MODES).forEach(([key, value]) => {
      const tab = make("button", { class:"rk-tab" + (key === activeMode ? " active" : ""), "data-mode":key }, 
        key === "programming" ? "Program" : key === "testing" ? "Testing" : key === "caption" ? "Caption" : "Chat");
      tab.addEventListener("click", () => render(key));
      tabs.appendChild(tab);
    });
    panel.appendChild(tabs);

    const content = make("main", { class:"rk-content" });
    content.append(make("h2", { class:"rk-title" }, MODES[activeMode].title));
    content.append(make("div", { class:"rk-hint" }, MODES[activeMode].hint));

    const options = make("div", { class:"rk-options" });
    if (activeMode === "caption") {
      options.append(optionSelect("rk-platform", ["LinkedIn","Instagram","General"]), optionSelect("rk-tone", ["Natural human tone","Professional","Casual"]));
    } else if (activeMode === "programming") {
      options.append(optionSelect("rk-operation", ["Build App","Optimize Code"]), optionSelect("rk-language", ["Auto-detect","Python","C","C++","Java","JavaScript","HTML/CSS/JavaScript"]));
    } else if (activeMode === "testing") {
      options.append(optionSelect("rk-test-type", ["Both","Code testing","Logic evaluation"]), optionSelect("rk-test-language", ["Auto-detect","Python","C","C++","Java","JavaScript"]));
    }
    if (options.children.length) content.appendChild(options);

    const input = make("textarea", { class:"rk-input", id:"rk-input", placeholder:MODES[activeMode].placeholder });
    content.appendChild(input);
    const actions = make("div", { class:"rk-actions" });
    const submit = make("button", { class:"rk-primary" }, "Prepare request");
    const clear = make("button", { class:"rk-secondary" }, "Clear");
    actions.append(submit, clear);
    content.appendChild(actions);
    const output = make("div", { class:"rk-output empty" }, "Connect your secure RK Smart GPT backend to generate AI responses. This extension preview does not call an AI model yet.");
    content.appendChild(output);
    panel.appendChild(content);

    const footer = make("footer", { class:"rk-foot" });
    footer.append(make("span", { class:"rk-status" }));
    footer.firstChild.append(make("i", { class:"rk-dot" }), document.createTextNode("Ready"));
    footer.append(make("span", {}, "Local preview"));
    panel.appendChild(footer);

    minBtn.addEventListener("click", () => {
      minimized = !minimized;
      panel.classList.toggle("rk-minimized", minimized);
      minBtn.textContent = minimized ? "□" : "−";
    });
    closeBtn.addEventListener("click", () => {
      host.remove();
      host = null; shadow = null; panel = null;
    });
    clear.addEventListener("click", () => {
      input.value = "";
      output.textContent = "Input cleared.";
      output.classList.add("empty");
      input.focus();
    });
    submit.addEventListener("click", async () => {
      const value = input.value.trim();
      if (!value) { showToast("Enter your request first."); input.focus(); return; }
      const request = {
        mode: activeMode, input: value,
        platform: shadow.getElementById("rk-platform")?.value || null,
        tone: shadow.getElementById("rk-tone")?.value || null,
        operation: shadow.getElementById("rk-operation")?.value || null,
        language: shadow.getElementById("rk-language")?.value || shadow.getElementById("rk-test-language")?.value || null,
        testType: shadow.getElementById("rk-test-type")?.value || null,
        createdAt: new Date().toISOString()
      };
      await saveRequest(request);
      output.classList.remove("empty");
      output.textContent = "Your request has been saved locally. AI generation is not connected in this extension build.\n\n" + JSON.stringify(request, null, 2);
      showToast("Request saved on this device");
    });

    // Rebind drag handlers every time the panel is rendered.
    header.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button")) return;
      const rect = panel.getBoundingClientRect();
      dragState = { x:event.clientX, y:event.clientY, right:window.innerWidth-rect.right, bottom:window.innerHeight-rect.bottom };
      header.setPointerCapture(event.pointerId);
    });
    header.addEventListener("pointermove", (event) => {
      if (!dragState) return;
      panel.style.right = Math.max(0, dragState.right - (event.clientX-dragState.x)) + "px";
      panel.style.bottom = Math.max(0, dragState.bottom - (event.clientY-dragState.y)) + "px";
    });
    header.addEventListener("pointerup", () => dragState = null);
    header.addEventListener("pointercancel", () => dragState = null);
  }

  function open(mode) {
    render(mode);
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "RK_SMART_GPT_OPEN") open(message.mode);
  });
  window.addEventListener("rk-smart-gpt-open", (event) => open(event.detail?.mode || "chat"));

  loadRecent();
})();
