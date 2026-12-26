import { subscribeToAuth, logoutUser } from "./services/auth-service.js";
import { renderNavbar } from "./components/navbar.js";
import { renderWelcomePage } from "./pages/welcome-page.js";
import { renderAuthPage } from "./pages/auth-page.js";
import { renderDonorPage } from "./pages/donor-page.js";
import { renderNgoPage } from "./pages/ngo-page.js";
import { renderVolunteerPage } from "./pages/volunteer-page.js";
import { renderAdminPage } from "./pages/admin-page.js";
import { createAppShell } from "./components/sidebar.js";

const appEl = document.getElementById("app");
let activePage = null;

function mount(node) {
  if (activePage?.cleanup) activePage.cleanup();
  appEl.innerHTML = "";
  appEl.appendChild(node);
  activePage = node;
}
function renderRoleView(role, targetContainer, user) {
  targetContainer.innerHTML = "";

  if (role === "ngo") {
    targetContainer.appendChild(renderNgoPage(user));
  } else if (role === "volunteer") {
    targetContainer.appendChild(renderVolunteerPage(user));
  } else {
    targetContainer.appendChild(renderDonorPage(user));
  }
}

subscribeToAuth((user) => {
  if (!user) {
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
      await logoutUser(); // Use your existing sign-out function name from auth-service.js
    },
  });

  renderRoleView(defaultRole, mainContent, user);
  mount(shell);
});
  

  const wrapper = document.createElement("div");
  wrapper.appendChild(renderNavbar(user, () => logoutUser()));

  let page;
  switch (user.role) {
    case "donor":
      page = renderDonorPage(user);
      break;
    case "ngo":
      page = renderNgoPage(user);
      break;
    case "volunteer":
      page = renderVolunteerPage(user);
      break;
    case "admin":
      page = renderAdminPage(user);
      break;
    default:
      page = renderAuthPage("login");
  }

  wrapper.appendChild(page);
  wrapper.cleanup = () => page.cleanup?.();
  mount(wrapper);
});