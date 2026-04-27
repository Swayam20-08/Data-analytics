const STORAGE_KEY = "comment_analyser_user";

const navbar = document.getElementById("navbar");
const navActions = document.getElementById("navActions");

const authSection = document.getElementById("authSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginContainer = document.getElementById("loginContainer");
const signupContainer = document.getElementById("signupContainer");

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
window.addEventListener("scroll", setScrolledNav);
setScrolledNav();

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
    navActions.innerHTML = '';
    authSection.classList.remove("hidden");
    dashboardSection.classList.add("hidden");
    loginContainer.classList.add("active");
    signupContainer.classList.remove("active");
  } else {
    navActions.innerHTML = `
      <span class="btn btn-outline">Hi, ${user.name || "User"}</span>
      <button class="btn btn-primary" id="logoutBtn">Logout</button>
    `;
    authSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    
    document.getElementById("logoutBtn").addEventListener("click", () => {
      clearLoggedInUser();
      setNavForAuthState();
    });
  }
}

switchToSignup.addEventListener("click", () => {
  loginContainer.classList.remove("active");
  signupContainer.classList.add("active");
});

switchToLogin.addEventListener("click", () => {
  signupContainer.classList.remove("active");
  loginContainer.classList.add("active");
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
  loginForm.reset();
  setNavForAuthState();
});

setNavForAuthState();

// Dashboard Logic
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    tabContents.forEach(c => c.classList.remove('active'));
    
    btn.classList.add('active');
    document.getElementById(btn.getAttribute('data-tab')).classList.add('active');
  });
});

// Single Comment Analysis
const analyzeBtn = document.getElementById('analyzeBtn');
const commentInput = document.getElementById('commentInput');
const singleResult = document.getElementById('singleResult');

if(analyzeBtn) {
  analyzeBtn.addEventListener('click', () => {
    if (!getLoggedInUser()) {
      setNavForAuthState();
      return;
    }
    const text = commentInput.value.trim();
    if(!text) return;
    
    analyzeBtn.textContent = 'Analysing...';
    analyzeBtn.disabled = true;
    
    fetch('http://127.0.0.1:5000/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ comment: text })
    })
    .then(res => res.json())
    .then(data => {
      const label = data.label;
      const confidence = (data.score * 100).toFixed(1);
      
      const posScore = (data.probabilities.Positive * 100).toFixed(1);
      const neuScore = (data.probabilities.Neutral * 100).toFixed(1);
      const negScore = (data.probabilities.Negative * 100).toFixed(1);
      
      let chipClass = 'chip-neutral';
      let emoji = '🔵';
      if(label === 'Positive') { chipClass = 'chip-positive'; emoji = '🟢'; }
      if(label === 'Negative') { chipClass = 'chip-negative'; emoji = '🔴'; }
      
      document.getElementById('sentimentLabel').textContent = `${emoji} ${label}`;
      document.getElementById('sentimentLabel').className = `chip ${chipClass}`;
      document.getElementById('confidenceScore').textContent = `${confidence}% Confidence`;
      
      document.getElementById('posScore').textContent = `${posScore}%`;
      document.getElementById('posBar').style.width = `${posScore}%`;
      document.getElementById('posBar').style.background = '#22c55e';
      
      document.getElementById('neuScore').textContent = `${neuScore}%`;
      document.getElementById('neuBar').style.width = `${neuScore}%`;
      document.getElementById('neuBar').style.background = '#94a3b8';
      
      document.getElementById('negScore').textContent = `${negScore}%`;
      document.getElementById('negBar').style.width = `${negScore}%`;
      document.getElementById('negBar').style.background = '#ef4444';
      
      singleResult.classList.remove('hidden');
      analyzeBtn.textContent = 'Analyse Sentiment';
      analyzeBtn.disabled = false;
    })
    .catch(err => {
      console.error(err);
      analyzeBtn.textContent = 'Analyse Sentiment';
      analyzeBtn.disabled = false;
      alert("Error connecting to ML backend. Make sure backend.py is running!");
    });
  });
}

// Dataset Upload & Chart.js
const fileDropArea = document.getElementById('fileDropArea');
const csvFileInput = document.getElementById('csvFileInput');
const analyzeDatasetBtn = document.getElementById('analyzeDatasetBtn');
const datasetResult = document.getElementById('datasetResult');

let sentimentChart = null;

if(csvFileInput) {
  csvFileInput.addEventListener('change', (e) => {
    if(e.target.files.length > 0) {
      document.querySelector('.drop-msg').innerHTML = `File selected: <strong>${e.target.files[0].name}</strong>`;
      analyzeDatasetBtn.disabled = false;
    }
  });
  
  fileDropArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    fileDropArea.classList.add('dragover');
  });
  
  fileDropArea.addEventListener('dragleave', () => {
    fileDropArea.classList.remove('dragover');
  });
  
  fileDropArea.addEventListener('drop', (e) => {
    e.preventDefault();
    fileDropArea.classList.remove('dragover');
    if(e.dataTransfer.files.length > 0) {
      csvFileInput.files = e.dataTransfer.files;
      document.querySelector('.drop-msg').innerHTML = `File selected: <strong>${e.dataTransfer.files[0].name}</strong>`;
      analyzeDatasetBtn.disabled = false;
    }
  });
  
  analyzeDatasetBtn.addEventListener('click', () => {
    if (!getLoggedInUser()) {
      setNavForAuthState();
      return;
    }
    
    if(!csvFileInput.files || csvFileInput.files.length === 0) return;
    
    analyzeDatasetBtn.textContent = 'Processing...';
    analyzeDatasetBtn.disabled = true;
    
    const formData = new FormData();
    formData.append('file', csvFileInput.files[0]);

    fetch('http://127.0.0.1:5000/predict_batch', {
      method: 'POST',
      body: formData
    })
    .then(res => res.json())
    .then(data => {
      if(data.error) {
        alert(data.error);
        analyzeDatasetBtn.textContent = 'Process Dataset';
        analyzeDatasetBtn.disabled = false;
        return;
      }
      
      const total = data.total;
      const pos = data.positive;
      const neg = data.negative;
      const neu = data.neutral;
      
      document.getElementById('totalComments').textContent = total.toLocaleString();
      document.getElementById('totalPositive').textContent = pos.toLocaleString();
      document.getElementById('totalNeutral').textContent = neu.toLocaleString();
      document.getElementById('totalNegative').textContent = neg.toLocaleString();
      
      // Determine trend
      let trendLabel = "Neutral 🔵";
      if(pos > neg && pos > neu) trendLabel = "Positive 🟢";
      if(neg > pos && neg > neu) trendLabel = "Negative 🔴";
      document.getElementById('datasetTrend').textContent = trendLabel;
      
      datasetResult.classList.remove('hidden');
      analyzeDatasetBtn.textContent = 'Process Dataset';
      analyzeDatasetBtn.disabled = false;

      // Render Chart.js
      const ctx = document.getElementById('sentimentChart').getContext('2d');
      if(sentimentChart) {
        sentimentChart.destroy();
      }
      sentimentChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['Positive', 'Neutral', 'Negative'],
          datasets: [{
            data: [pos, neu, neg],
            backgroundColor: ['#22c55e', '#94a3b8', '#ef4444'],
            borderWidth: 0,
            hoverOffset: 10
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                font: {
                  family: "'Inter', sans-serif",
                  size: 14
                }
              }
            }
          },
          cutout: '70%'
        }
      });
      
    })
    .catch(err => {
      console.error(err);
      analyzeDatasetBtn.textContent = 'Process Dataset';
      analyzeDatasetBtn.disabled = false;
      alert("Error connecting to ML backend. Make sure backend.py is running!");
    });
  });
}
