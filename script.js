const app = document.getElementById("app");

const screens = {
  landing: document.getElementById("screen-landing"),
  home: document.getElementById("screen-home"),
  write: document.getElementById("screen-write"),
  waiting: document.getElementById("screen-waiting"),
  unlock: document.getElementById("screen-unlock"),
  poemWaiting: document.getElementById("screen-poem-waiting"),
  poemUnlock: document.getElementById("screen-poem-unlock"),
  reader: document.getElementById("screen-reader"),
  readerCampus: document.getElementById("screen-reader-campus"),
  poem: document.getElementById("screen-poem"),
  poemWrite: document.getElementById("screen-poem-write"),
  profile: document.getElementById("screen-profile")
};

const state = {
  screen: "landing",
  activeSide: "left",
  profileTab: "posts",
  readerFlipped: false,
  drafts: [],
  pendingExitScreen: null,
  votes: {},
  thirdFaceComments: {
    farewell: [],
    campus: []
  }
};

function render() {
  app.innerHTML = "";
  document.body.classList.toggle("landing-mode", state.screen === "landing");
  const targetScreen =
    state.screen === "reader-campus" ? "readerCampus" :
    state.screen === "poem-write" ? "poemWrite" :
    state.screen === "poem-waiting" ? "poemWaiting" :
    state.screen === "poem-unlock" ? "poemUnlock" :
    state.screen;
  app.appendChild(screens[targetScreen].content.cloneNode(true));

  if (state.screen === "reader" || state.screen === "reader-campus") {
    syncReaderFlip();
  }

  if (state.screen === "profile") {
    syncProfileTab(state.profileTab);
    renderDrafts();
  }

  if (state.screen === "reader" || state.screen === "reader-campus") {
    syncVotes();
    renderThirdFaceComments();
  }

  bindEvents();
  resetAppScroll();
}

function bindEvents() {
  document.querySelectorAll("[data-go]").forEach((node) => {
    node.addEventListener("click", () => {
      state.screen = node.dataset.go;
      if (node.dataset.go === "reader" || node.dataset.go === "reader-campus") {
        state.readerFlipped = false;
      }
      render();
    });
  });

  document.querySelectorAll("[data-nav]").forEach((node) => {
    node.addEventListener("click", () => {
      state.screen = node.dataset.nav;
      state.readerFlipped = false;
      render();
    });
  });

  document.querySelectorAll("[data-profile-tab]").forEach((node) => {
    node.addEventListener("click", () => {
      state.profileTab = node.dataset.profileTab;
      syncProfileTab(state.profileTab);
    });
  });

  const exitButton = document.querySelector("[data-exit]");
  if (exitButton) {
    exitButton.addEventListener("click", () => {
      state.pendingExitScreen = state.screen;
      openExitModal();
    });
  }

  const copyButton = document.querySelector("[data-copy]");
  if (copyButton) {
    copyButton.addEventListener("click", async () => {
      const link = "https://b-side.demo/invite/8Q2L9X";
      try {
        await navigator.clipboard.writeText(link);
        copyButton.textContent = "已复制";
      } catch (error) {
        window.alert(`邀请链接：${link}`);
      }
    });
  }

  const randomMatchButton = document.querySelector("[data-random-match]");
  if (randomMatchButton) {
    randomMatchButton.addEventListener("click", () => {
      openMatchModal();
    });
  }

  const flipCard = document.querySelector(".flip-card");
  if (flipCard) {
    flipCard.addEventListener("click", () => {
      flipCard.classList.toggle("flipped");
    });
  }

  const readerFlipCard = document.querySelector(".reader-flip-card");
  if (readerFlipCard) {
    readerFlipCard.addEventListener("click", () => {
      state.readerFlipped = !state.readerFlipped;
      syncReaderFlip();
    });
  }

  document.querySelectorAll("[data-vote-group]").forEach((button) => {
    button.addEventListener("click", () => {
      const group = button.dataset.voteGroup;
      state.votes[group] = button.dataset.voteOption;
      syncVotes();
    });
  });

  document.querySelectorAll("[data-third-face]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.thirdFace;
      const box = document.querySelector(`[data-third-face-box="${target}"]`);
      if (box) {
        box.classList.toggle("hidden");
      }
    });
  });

  document.querySelectorAll("[data-third-face-submit]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.thirdFaceSubmit;
      const input = document.querySelector(`[data-third-face-input="${target}"]`);
      if (!input) {
        return;
      }

      const value = input.value.trim();
      if (!value) {
        return;
      }

      state.thirdFaceComments[target].unshift({
        author: "@第三面观察员",
        body: value
      });

      input.value = "";
      const box = document.querySelector(`[data-third-face-box="${target}"]`);
      if (box) {
        box.classList.add("hidden");
      }
      renderThirdFaceComments();
    });
  });
}

function resetAppScroll() {
  app.scrollTop = 0;
  window.requestAnimationFrame(() => {
    app.scrollTop = 0;
  });
}

function syncReaderFlip() {
  const readerFlipCard = document.querySelector(".reader-flip-card");
  if (readerFlipCard) {
    readerFlipCard.classList.toggle("flipped", state.readerFlipped);
  }
}

function syncProfileTab(tab) {
  document.querySelectorAll("[data-profile-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.profileTab === tab);
  });

  document.querySelectorAll("[data-profile-panel]").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.profilePanel === tab);
  });
}

function openExitModal() {
  const modal = document.getElementById("confirmModal");
  const saveButton = document.getElementById("saveDraftBtn");
  const discardButton = document.getElementById("discardDraftBtn");

  if (!modal || !saveButton || !discardButton) {
    return;
  }

  modal.classList.remove("hidden");

  saveButton.onclick = () => {
    saveDraftFromCurrentScreen();
    modal.classList.add("hidden");
    showToast();
    state.screen = "home";
    render();
  };

  discardButton.onclick = () => {
    modal.classList.add("hidden");
    state.screen = "home";
    render();
  };
}

function saveDraftFromCurrentScreen() {
  const isPoem = state.pendingExitScreen === "poem-write";
  const input = document.getElementById(isPoem ? "poemInput" : "storyInput");
  const value = input ? input.value.trim() : "";

  state.drafts.unshift({
    title: isPoem ? "双盲诗草稿" : "我们最后一次见面",
    preview: value || (isPoem ? "你听过月光的声音吗" : "我记得那天他其实笑着的。"),
    kind: isPoem ? "双盲诗" : "双面故事"
  });
}

function renderDrafts() {
  const draftList = document.getElementById("draftList");
  const draftCount = document.getElementById("draftCount");

  if (!draftList || !draftCount) {
    return;
  }

  draftCount.textContent = String(state.drafts.length);

  if (state.drafts.length === 0) {
    draftList.innerHTML = '<div class="draft-item"><strong>还没有草稿</strong><p>退出编辑时保存的内容会出现在这里。</p></div>';
    return;
  }

  draftList.innerHTML = state.drafts.map((draft) => `
    <div class="draft-item">
      <strong>${draft.title}</strong>
      <p>${draft.kind} · ${draft.preview}</p>
    </div>
  `).join("");
}

function showToast() {
  const toast = document.getElementById("toast");
  if (!toast) {
    return;
  }

  toast.classList.remove("hidden");
  window.setTimeout(() => {
    toast.classList.add("hidden");
  }, 1200);
}

function openMatchModal() {
  const modal = document.getElementById("matchModal");
  if (!modal) {
    return;
  }

  modal.classList.remove("hidden");
  window.setTimeout(() => {
    modal.classList.add("hidden");
  }, 1500);
}

function syncVotes() {
  document.querySelectorAll("[data-vote-group]").forEach((button) => {
    const group = button.dataset.voteGroup;
    const selected = state.votes[group] === button.dataset.voteOption;
    const label = button.dataset.voteLabel;
    const percent = button.dataset.votePercent;
    button.classList.toggle("selected", selected);
    button.innerHTML = `<span>更接近我的感受：${label}</span>${selected ? `<span class="vote-percent">${percent}%</span>` : ""}`;
  });
}

function renderThirdFaceComments() {
  Object.entries(state.thirdFaceComments).forEach(([group, comments]) => {
    const panel = document.querySelector(`[data-comment-panel="${group}"]`);
    if (!panel) {
      return;
    }

    panel.querySelectorAll(".comment.dynamic").forEach((node) => node.remove());

    comments.forEach((comment) => {
      const div = document.createElement("div");
      div.className = "comment dynamic";
      div.innerHTML = `<strong>${comment.author}</strong><p>${comment.body}</p>`;
      panel.appendChild(div);
    });
  });
}

render();
