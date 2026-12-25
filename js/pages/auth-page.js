import { loginUser, registerUser } from "../services/auth-service.js";
import { showToast } from "../utils/toast.js";

export function renderAuthPage(initialMode = "login") {
  const container = document.createElement("div");
  container.className = "page-container";
  container.style.maxWidth = "460px";

  let mode = initialMode; // "login" | "register"

  function draw() {
    container.innerHTML = `
      <div class="panel">
        <h2 style="margin-top:0;color:#0f766e;">FoodBridge</h2>
        <p style="color:#475569;font-size:0.9rem;">Zero Food Waste, Zero Hunger</p>
        <div class="tabs">
          <button type="button" class="tab-btn ${mode === "login" ? "active" : ""}" id="tab-login">Login</button>
          <button type="button" class="tab-btn ${mode === "register" ? "active" : ""}" id="tab-register">Register</button>
        </div>
        <form id="auth-form">
          ${
            mode === "register"
              ? `
            <div class="form-group" style="margin-bottom:10px;">
              <label>Full Name *</label>
              <input type="text" id="auth-name" required>
            </div>
            <div class="form-group" style="margin-bottom:10px;">
              <label>Role *</label>
              <select id="auth-role">
                <option value="donor">Food Donor (Restaurant / Hotel / Hostel / PG)</option>
                <option value="ngo">NGO / Food Bank</option>
                <option value="volunteer">Volunteer</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:10px;">
              <label>Organization (optional for volunteers)</label>
              <input type="text" id="auth-org">
            </div>
            <div class="form-group" style="margin-bottom:10px;">
              <label>Phone</label>
              <input type="tel" id="auth-phone">
            </div>`
              : ""
          }
          <div class="form-group" style="margin-bottom:10px;">
            <label>Email *</label>
            <input type="email" id="auth-email" required>
          </div>
          <div class="form-group" style="margin-bottom:14px;">
            <label>Password *</label>
            <input type="password" id="auth-password" minlength="6" required>
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;">
            ${mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>
    `;

    container.querySelector("#tab-login").addEventListener("click", () => {
      mode = "login";
      draw();
    });
    container.querySelector("#tab-register").addEventListener("click", () => {
      mode = "register";
      draw();
    });

    container.querySelector("#auth-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = container.querySelector("#auth-email").value.trim();
      const password = container.querySelector("#auth-password").value;

      try {
        if (mode === "login") {
          await loginUser(email, password);
          showToast("Welcome back!", "success");
        } else {
          const name = container.querySelector("#auth-name").value.trim();
          const role = container.querySelector("#auth-role").value;
          const organization = container.querySelector("#auth-org").value.trim();
          const phone = container.querySelector("#auth-phone").value.trim();
          await registerUser({ name, email, password, role, organization, phone });
          showToast("Account created! Awaiting admin verification.", "success");
        }
      } catch (err) {
        showToast(err.message || "Authentication failed", "error");
      }
    });
  }

  draw();
  return container;
}