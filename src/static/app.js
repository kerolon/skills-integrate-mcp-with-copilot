document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const messageDiv = document.getElementById("message");
  const loginBtn = document.getElementById("login-btn");
  const loginBtnText = document.getElementById("login-btn-text");
  const loginModal = document.getElementById("login-modal");
  const loginForm = document.getElementById("login-form");
  const closeLoginBtn = document.getElementById("close-login");

  let authToken = sessionStorage.getItem("teacherAuthToken");
  let authUsername = sessionStorage.getItem("teacherAuthUsername");

  function authHeaders(headers = {}) {
    return authToken
      ? { ...headers, Authorization: `Bearer ${authToken}` }
      : headers;
  }

  function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");
    setTimeout(() => messageDiv.classList.add("hidden"), 5000);
  }

  function updateAdminUi() {
    const isTeacher = Boolean(authToken);
    loginBtnText.textContent = isTeacher
      ? `Logout (${authUsername})`
      : "Teacher Login";
    document.querySelectorAll(".register-student-btn").forEach((button) => {
      button.classList.toggle("hidden", !isTeacher);
    });
    document.querySelectorAll(".delete-btn").forEach((button) => {
      button.classList.toggle("hidden", !isTeacher);
    });
  }

  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );
      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to unregister. Please try again.", "error");
      console.error("Error unregistering:", error);
    }
  }

  async function handleRegister(event) {
    const activity = event.target.getAttribute("data-activity");
    const email = window.prompt(`Enter the student email for ${activity}:`);
    if (!email) return;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
          headers: authHeaders(),
        }
      );
      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();
      activitiesList.innerHTML = "";

      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft =
          details.max_participants - details.participants.length;
        const participantsHTML =
          details.participants.length > 0
            ? `<div class="participants-section">
                <h5>Participants:</h5>
                <ul class="participants-list">
                  ${details.participants
                    .map(
                      (email) =>
                        `<li>
                          <span class="participant-email">${email}</span>
                          <button class="delete-btn ${authToken ? "" : "hidden"}"
                            data-activity="${name}"
                            data-email="${email}"
                            aria-label="Remove ${email}">❌</button>
                        </li>`
                    )
                    .join("")}
                </ul>
              </div>`
            : "<p><em>No participants yet</em></p>";

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <button class="register-student-btn ${authToken ? "" : "hidden"}"
            type="button" data-activity="${name}">
            Register Student
          </button>
          <div class="participants-container">
            ${participantsHTML}
          </div>
        `;

        activitiesList.appendChild(activityCard);
      });

      document.querySelectorAll(".delete-btn").forEach((button) => {
        button.addEventListener("click", handleUnregister);
      });
      document.querySelectorAll(".register-student-btn").forEach((button) => {
        button.addEventListener("click", handleRegister);
      });
      updateAdminUi();
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  loginBtn.addEventListener("click", async () => {
    if (authToken) {
      await fetch("/auth/logout", {
        method: "POST",
        headers: authHeaders(),
      });
      authToken = null;
      authUsername = null;
      sessionStorage.removeItem("teacherAuthToken");
      sessionStorage.removeItem("teacherAuthUsername");
      showMessage("Logged out successfully", "success");
      fetchActivities();
      return;
    }
    loginModal.classList.remove("hidden");
  });

  closeLoginBtn.addEventListener("click", () =>
    loginModal.classList.add("hidden")
  );

  loginModal.addEventListener("click", (event) => {
    if (event.target === loginModal) loginModal.classList.add("hidden");
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();

      if (!response.ok) {
        showMessage(result.detail || "Login failed", "error");
        return;
      }

      authToken = result.token;
      authUsername = result.username;
      sessionStorage.setItem("teacherAuthToken", authToken);
      sessionStorage.setItem("teacherAuthUsername", authUsername);
      loginForm.reset();
      loginModal.classList.add("hidden");
      showMessage(result.message, "success");
      fetchActivities();
    } catch (error) {
      showMessage("Login failed. Please try again.", "error");
      console.error("Error logging in:", error);
    }
  });

  fetchActivities();
});
