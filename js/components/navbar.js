export function renderNavbar(user, onLogout) {
  const nav = document.createElement("header");
  nav.className = "navbar";

  const verifiedText = user.verified ? "Verified" : "Pending Verification";

  nav.innerHTML = `
    <div class="navbar-brand">FoodBridge</div>
    <div class="navbar-meta">
      <span>${user.organization || user.name}</span>
      <span class="role-pill">${user.role}</span>
      <span class="badge ${user.verified ? "badge-green" : "badge-amber"}">${verifiedText}</span>
      <button type="button" class="btn btn-secondary" id="logout-btn">Logout</button>
    </div>
  `;

  nav.querySelector("#logout-btn").addEventListener("click", onLogout);
  return nav;
}