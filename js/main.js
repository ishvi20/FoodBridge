import { subscribeToAuth, logoutUser } from "./services/auth-service.js";
import { renderWelcomePage } from "./pages/welcome-page.js";
import { renderDonorPage } from "./pages/donor-page.js";
import { renderNgoPage } from "./pages/ngo-page.js";
import { renderVolunteerPage } from "./pages/volunteer-page.js";
import { renderAdminPage } from "./pages/admin-page.js";
import { createAppShell } from "./components/sidebar.js";
import { createVoiceAssistant } from "./components/voice-assistant.js";
import { renderSettingsPage } from "./pages/settings-page.js";

if (localStorage.getItem("fb_theme") === "dark") {
  document.body.classList.add("dark-theme");
}

const appEl = document.getElementById("app");
let activePage = null;

function mount(node) {
  if (activePage?.cleanup) activePage.cleanup();
  appEl.innerHTML = "";
  appEl.appendChild(node);
  activePage = node;
}

let activeRolePage = null;

function renderRoleView(role, targetContainer, user) {
  if (activeRolePage?.cleanup) activeRolePage.cleanup();
  targetContainer.innerHTML = "";

  let page;
  if (role === "ngo") {
    page = renderNgoPage(user);
  } else if (role === "volunteer") {
    page = renderVolunteerPage(user);
  } else if (role === "admin") {
    page = renderAdminPage(user);
  } else if (role === "settings") {
    page = renderSettingsPage(user);
  } else {
    page = renderDonorPage(user);
  }

  targetContainer.appendChild(page);
  activeRolePage = page;
}

subscribeToAuth((user) => {
  if (!user) {
    activeRolePage = null;
    mount(renderWelcomePage());
    return;
  }

  const defaultRole = "donor";

  const { shell, mainContent } = createAppShell({
    user,
    activeRole: defaultRole,
    onSelectRole: (selectedRole, container) => {
      renderRoleView(selectedRole, container, user);
    },
    onLogout: async () => {
      await logoutUser();
    },
  });

  renderRoleView(defaultRole, mainContent, user);

  const voiceAssistant = createVoiceAssistant({
    onNavigate: (role) => {
      const btn = shell.querySelector(`.sidebar-nav-btn[data-role="${role}"]`);
      if (btn) btn.click();
    },
    onLogout: async () => {
      await logoutUser();
    },
  });

  shell.appendChild(voiceAssistant);

  shell.cleanup = () => {
    voiceAssistant.cleanup?.();
    activeRolePage?.cleanup?.();
    activeRolePage = null;
  };

  mount(shell);
});