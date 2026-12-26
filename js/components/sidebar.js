export function createAppShell({ user, activeRole, onSelectRole, onLogout }) {
  const shell = document.createElement("div");
  shell.className = "app-shell";

  const userEmail = user?.email || "Account";

  shell.innerHTML = `
    <aside class="app-sidebar">
      <div class="sidebar-brand">
        <span class="sidebar-brand-title">FoodBridge</span>
        <span class="sidebar-brand-sub">Zero Waste. Zero Hunger.</span>
      </div>

      <nav class="sidebar-nav" aria-label="Role navigation">
        <button type="button" class="sidebar-nav-btn ${activeRole === "donor" ? "active" : ""}" data-role="donor">
          <span class="nav-icon">🍱</span>
          <span>Donate Food</span>
        </button>

        <button type="button" class="sidebar-nav-btn ${activeRole === "ngo" ? "active" : ""}" data-role="ngo">
          <span class="nav-icon">🏢</span>
          <span>NGO / Receiver</span>
        </button>

        <button type="button" class="sidebar-nav-btn ${activeRole === "volunteer" ? "active" : ""}" data-role="volunteer">
          <span class="nav-icon">🚴</span>
          <span>Volunteer</span>
        </button>
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-user" title="${userEmail}">${userEmail}</div>
        <button type="button" class="sidebar-logout-btn" id="sidebar-logout-btn">
          Log out
        </button>
      </div>
    </aside>

    <main class="app-main" id="app-main-content"></main>
  `;

  const mainContent = shell.querySelector("#app-main-content");
  const navButtons = shell.querySelectorAll(".sidebar-nav-btn");

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const selectedRole = btn.dataset.role;

      navButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      onSelectRole(selectedRole, mainContent);
    });
  });

  shell.querySelector("#sidebar-logout-btn").addEventListener("click", () => {
    if (typeof onLogout === "function") {
      onLogout();
    }
  });

  return { shell, mainContent };
}