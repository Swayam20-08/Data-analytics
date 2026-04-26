const STORAGE_KEY = "comment_analyser_user";

const navbar = document.getElementById("navbar");
const navLinks = document.getElementById("navLinks");
const navActions = document.getElementById("navActions");
const menuToggle = document.getElementById("menuToggle");

const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const getStartedBtn = document.getElementById("getStartedBtn");

const loginModal = document.getElementById("loginModal");
const signupModal = document.getElementById("signupModal");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginError = document.getElementById("loginError");
const signupError = document.getElementById("signupError");
const signupSuccess = document.getElementById("signupSuccess");

const switchToSignup = document.getElementById("switchToSignup");
const switchToLogin = document.getElementById("switchToLogin");

function setScrolledNav() {
  navbar.classList.toggle("scrolled", window.scrollY > 8);
}

function openModal(modal) {
  modal.classList.remove("hidden");
}

function closeModal(modal) {
  modal.classList.add("hidden");
}

function closeAllModals() {
  closeModal(loginModal);
  closeModal(signupModal);
}

function getLoggedInUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (_err) {
    return null;
  }
}

function setLoggedInUser(user) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

function clearLoggedInUser() {
  localStorage.removeItem(STORAGE_KEY);
}

function setNavForAuthState() {
  const user = getLoggedInUser();
  if (!user) {
    navActions.innerHTML = `
      <button class="btn btn-outline" id="loginBtn">Login</button>
      <button class="btn btn-primary" id="signupBtn">Sign Up</button>
    `;
    dashboardSection.classList.add("hidden");
  } else {
    navActions.innerHTML = `
      <span class="btn btn-outline">Hi, ${user.name || "User"}</span>
      <button class="btn btn-primary" id="logoutBtn">Logout</button>
    `;
    dashboardSection.classList.remove("hidden");
  }
  rebindNavButtons();
}

function rebindNavButtons() {
  const dynamicLoginBtn = document.getElementById("loginBtn");
  const dynamicSignupBtn = document.getElementById("signupBtn");
  const logoutBtn = document.getElementById("logoutBtn");

  if (dynamicLoginBtn) {
    dynamicLoginBtn.addEventListener("click", () => openModal(loginModal));
  }
  if (dynamicSignupBtn) {
    dynamicSignupBtn.addEventListener("click", () => openModal(signupModal));
  }
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearLoggedInUser();
      setNavForAuthState();
      window.location.hash = "#home";
    });
  }
}

window.addEventListener("scroll", setScrolledNav);
setScrolledNav();

menuToggle.addEventListener("click", () => {
  navLinks.classList.toggle("open");
  navActions.classList.toggle("open");
});

if (loginBtn) {
  loginBtn.addEventListener("click", () => openModal(loginModal));
}

if (signupBtn) {
  signupBtn.addEventListener("click", () => openModal(signupModal));
}

if (getStartedBtn) {
  getStartedBtn.addEventListener("click", () => {
    const user = getLoggedInUser();
    if (user) {
      dashboardSection.classList.remove("hidden");
      dashboardSection.scrollIntoView({ behavior: "smooth" });
      return;
    }
    openModal(signupModal);
  });
}

document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    const modalId = e.currentTarget.getAttribute("data-close");
    const modal = document.getElementById(modalId);
    closeModal(modal);
  });
});

window.addEventListener("click", (e) => {
  if (e.target === loginModal) closeModal(loginModal);
  if (e.target === signupModal) closeModal(signupModal);
});

switchToSignup.addEventListener("click", () => {
  closeModal(loginModal);
  openModal(signupModal);
});

switchToLogin.addEventListener("click", () => {
  closeModal(signupModal);
  openModal(loginModal);
});

signupForm.addEventListener("submit", (e) => {
  e.preventDefault();
  signupError.textContent = "";
  signupSuccess.textContent = "";

  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value;
  const confirmPassword = document.getElementById("signupConfirmPassword").value;

  if (!name || !email || !password || !confirmPassword) {
    signupError.textContent = "Please fill all fields.";
    return;
  }

  if (password !== confirmPassword) {
    signupError.textContent = "Passwords do not match.";
    return;
  }

  localStorage.setItem(
    `comment_analyser_registered_${email.toLowerCase()}`,
    JSON.stringify({ name, email, password })
  );
  signupSuccess.textContent = "Account created! Please login.";
  signupForm.reset();
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  loginError.textContent = "";

  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  if (!email || !password) {
    loginError.textContent = "Please enter email and password.";
    return;
  }

  const saved = localStorage.getItem(`comment_analyser_registered_${email}`);
  if (!saved) {
    loginError.textContent = "No account found. Please sign up first.";
    return;
  }

  const user = JSON.parse(saved);
  if (user.password !== password) {
    loginError.textContent = "Invalid credentials.";
    return;
  }

  setLoggedInUser({ name: user.name, email: user.email });
  closeAllModals();
  loginForm.reset();
  setNavForAuthState();
  dashboardSection.scrollIntoView({ behavior: "smooth" });
});

setNavForAuthState();
