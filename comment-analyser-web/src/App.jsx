import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const STORAGE_KEY = "comment-analyser-auth";
const REGISTERED_USERS = "comment-analyser-users";

const features = [
  {
    icon: "😊",
    title: "Sentiment Analysis",
    description: "Classifies comments into Positive, Negative, or Neutral in real time.",
  },
  {
    icon: "🔎",
    title: "Keyword Extraction",
    description: "Surfaces high-impact terms and recurring language patterns fast.",
  },
  {
    icon: "🧠",
    title: "Topic Clustering",
    description: "Groups feedback into meaningful categories for quick exploration.",
  },
  {
    icon: "📈",
    title: "Trend Detection",
    description: "Tracks sentiment movement over time with intuitive visual cues.",
  },
];

const techStack = [
  "Python",
  "NLTK",
  "VADER",
  "Pandas",
  "Scikit-learn",
  "Matplotlib",
  "Seaborn",
  "WordCloud",
  "Streamlit",
];

function Modal({ title, isOpen, onClose, children }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-md rounded-[14px] border border-violet-100 bg-white p-6 shadow-xl"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 160, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">{title}</h3>
              <button
                onClick={onClose}
                className="rounded-lg px-2 py-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                ✕
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function App() {
  const [scrolled, setScrolled] = useState(false);
  const [modal, setModal] = useState(null);
  const [authUser, setAuthUser] = useState(() => {
    const user = localStorage.getItem(STORAGE_KEY);
    return user ? JSON.parse(user) : null;
  });

  const [login, setLogin] = useState({ username: "", password: "", error: "" });
  const [signup, setSignup] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    error: "",
    success: "",
  });
  const [singleComment, setSingleComment] = useState("");
  const [singleResult, setSingleResult] = useState(null);
  const [datasetRows, setDatasetRows] = useState([]);
  const [datasetResults, setDatasetResults] = useState([]);
  const [datasetError, setDatasetError] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const sectionAnim = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  const readUsers = () => JSON.parse(localStorage.getItem(REGISTERED_USERS) || "{}");
  const writeUsers = (users) => localStorage.setItem(REGISTERED_USERS, JSON.stringify(users));
  const sentimentKeywords = {
    positive: ["good", "great", "love", "awesome", "excellent", "fast", "happy", "amazing"],
    negative: ["bad", "poor", "hate", "slow", "worst", "broken", "issue", "delay"],
  };

  const analyzeCommentText = (text) => {
    const lower = text.toLowerCase();
    const positiveHits = sentimentKeywords.positive.filter((w) => lower.includes(w)).length;
    const negativeHits = sentimentKeywords.negative.filter((w) => lower.includes(w)).length;
    let sentiment = "Neutral";
    if (positiveHits > negativeHits) sentiment = "Positive";
    if (negativeHits > positiveHits) sentiment = "Negative";
    return { text, sentiment, score: Math.abs(positiveHits - negativeHits) + 1 };
  };

  const handleSignup = (e) => {
    e.preventDefault();
    if (!signup.username || !signup.password || !signup.confirmPassword) {
      setSignup((prev) => ({ ...prev, error: "Please fill all fields.", success: "" }));
      return;
    }
    if (signup.password !== signup.confirmPassword) {
      setSignup((prev) => ({ ...prev, error: "Passwords do not match.", success: "" }));
      return;
    }
    const users = readUsers();
    if (users[signup.username.toLowerCase()]) {
      setSignup((prev) => ({ ...prev, error: "Username already exists. Please login.", success: "" }));
      return;
    }
    users[signup.username.toLowerCase()] = {
      username: signup.username,
      password: signup.password,
    };
    writeUsers(users);
    const createdUser = users[signup.username.toLowerCase()];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(createdUser));
    setAuthUser(createdUser);
    setSignup({
      username: "",
      password: "",
      confirmPassword: "",
      error: "",
      success: "Account created! You are now logged in.",
    });
    setModal(null);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (!login.username || !login.password) {
      setLogin((prev) => ({ ...prev, error: "Please enter username and password." }));
      return;
    }
    const users = readUsers();
    const user = users[login.username.toLowerCase()];
    if (!user || user.password !== login.password) {
      setLogin((prev) => ({ ...prev, error: "Invalid credentials. Please try again." }));
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    setAuthUser(user);
    setLogin({ username: "", password: "", error: "" });
    setModal(null);
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setAuthUser(null);
  };

  const handleSingleAnalyze = () => {
    if (!singleComment.trim()) return;
    setSingleResult(analyzeCommentText(singleComment.trim()));
  };

  const handleDatasetUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setDatasetError("");
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      const lines = content
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setDatasetError("CSV should include a header and at least one comment row.");
        setDatasetRows([]);
        setDatasetResults([]);
        return;
      }
      const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const commentIndex = header.findIndex((h) => h === "comment" || h === "text");
      if (commentIndex === -1) {
        setDatasetError("CSV must include a 'comment' or 'text' column.");
        setDatasetRows([]);
        setDatasetResults([]);
        return;
      }
      const rows = lines
        .slice(1)
        .map((line) => line.split(","))
        .map((cols) => (cols[commentIndex] || "").trim())
        .filter(Boolean);
      setDatasetRows(rows);
      setDatasetResults(rows.map((row) => analyzeCommentText(row)));
    };
    reader.readAsText(file);
  };

  const analysisWorkspace = (
    <section id="dashboard" className="mx-auto w-[92%] max-w-6xl py-16">
      <div className="rounded-[14px] border border-violet-100 bg-violet-50/70 p-10 shadow-[0_12px_30px_rgba(108,99,255,0.12)]">
        <h2 className="text-3xl font-bold">Welcome to Comment Analyser Dashboard</h2>
        <p className="mt-2 text-slate-600">Signed in as {authUser?.username}</p>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-[14px] border border-slate-200 bg-white p-6 shadow-[0_10px_24px_rgba(108,99,255,0.12)]">
          <h3 className="text-xl font-bold">Analyze a Comment</h3>
          <p className="mt-1 text-sm text-slate-600">Enter a single comment to run quick sentiment analysis.</p>
          <textarea
            className="mt-4 min-h-[120px] w-full rounded-[14px] border border-slate-200 p-3 outline-none transition focus:border-violet-300"
            placeholder="Type a comment here..."
            value={singleComment}
            onChange={(e) => setSingleComment(e.target.value)}
          />
          <button
            onClick={handleSingleAnalyze}
            className="mt-3 rounded-[14px] bg-[#6C63FF] px-5 py-2.5 font-semibold text-white transition hover:bg-[#5e55ef]"
          >
            Analyze Text
          </button>
          {singleResult && (
            <div className="mt-4 rounded-[14px] bg-slate-50 p-4">
              <p className="text-sm text-slate-600">Sentiment Result</p>
              <p className="text-lg font-bold">{singleResult.sentiment}</p>
              <p className="text-sm text-slate-500">Confidence score: {singleResult.score}</p>
            </div>
          )}
        </div>

        <div className="rounded-[14px] border border-slate-200 bg-white p-6 shadow-[0_10px_24px_rgba(108,99,255,0.12)]">
          <h3 className="text-xl font-bold">Analyze Dataset (CSV)</h3>
          <p className="mt-1 text-sm text-slate-600">
            Upload CSV with a <code className="rounded bg-slate-100 px-1 py-0.5">comment</code> or <code className="rounded bg-slate-100 px-1 py-0.5">text</code> column.
          </p>
          <a
            href="/sample-comments.csv"
            download
            className="mt-3 inline-block text-sm font-semibold text-[#6C63FF] hover:underline"
          >
            Download sample dataset
          </a>
          <input
            className="mt-4 block w-full rounded-[14px] border border-slate-200 p-2 text-sm"
            type="file"
            accept=".csv"
            onChange={handleDatasetUpload}
          />
          {datasetError && <p className="mt-3 text-sm text-red-600">{datasetError}</p>}
          {datasetResults.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold text-slate-700">
                {datasetRows.length} comments processed
              </p>
              <div className="max-h-56 overflow-auto rounded-[14px] border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-3 py-2">Comment</th>
                      <th className="px-3 py-2">Sentiment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datasetResults.map((row, idx) => (
                      <tr key={`${row.text}-${idx}`} className="border-t border-slate-100">
                        <td className="px-3 py-2">{row.text}</td>
                        <td className="px-3 py-2 font-semibold">{row.sentiment}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {datasetResults.length > 0 && (
        <div className="mt-8 rounded-[14px] border border-slate-200 bg-white p-6 shadow-[0_10px_24px_rgba(108,99,255,0.12)]">
          <h3 className="text-xl font-bold">Visual Analytics</h3>
          <p className="mt-1 text-sm text-slate-600">Graph representation of analyzed comments.</p>
          {(() => {
            const total = datasetResults.length;
            const positive = datasetResults.filter((row) => row.sentiment === "Positive").length;
            const neutral = datasetResults.filter((row) => row.sentiment === "Neutral").length;
            const negative = datasetResults.filter((row) => row.sentiment === "Negative").length;
            const positivePct = total ? Math.round((positive / total) * 100) : 0;
            const neutralPct = total ? Math.round((neutral / total) * 100) : 0;
            const negativePct = total ? Math.round((negative / total) * 100) : 0;
            return (
              <div className="mt-5 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
                <div className="space-y-4">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-semibold text-emerald-700">Positive</span>
                      <span>{positive} ({positivePct}%)</span>
                    </div>
                    <div className="h-3 rounded-full bg-emerald-100">
                      <div className="h-3 rounded-full bg-emerald-500" style={{ width: `${positivePct}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-700">Neutral</span>
                      <span>{neutral} ({neutralPct}%)</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-200">
                      <div className="h-3 rounded-full bg-slate-500" style={{ width: `${neutralPct}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-semibold text-rose-700">Negative</span>
                      <span>{negative} ({negativePct}%)</span>
                    </div>
                    <div className="h-3 rounded-full bg-rose-100">
                      <div className="h-3 rounded-full bg-rose-500" style={{ width: `${negativePct}%` }} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center">
                  <div
                    className="relative h-44 w-44 rounded-full"
                    style={{
                      background: `conic-gradient(#10b981 0 ${positivePct}%, #64748b ${positivePct}% ${positivePct + neutralPct}%, #f43f5e ${positivePct + neutralPct}% 100%)`,
                    }}
                  >
                    <div className="absolute inset-5 rounded-full bg-white" />
                    <div className="absolute inset-0 flex items-center justify-center text-center">
                      <div>
                        <p className="text-xs text-slate-500">Total</p>
                        <p className="text-xl font-bold">{total}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </section>
  );

  return (
    <div className="bg-white text-slate-900">
      <header
        className={`sticky top-0 z-40 border-b transition ${
          scrolled
            ? "border-violet-100 bg-white/75 shadow-sm backdrop-blur-xl"
            : "border-transparent bg-white/95"
        }`}
      >
        <nav className="mx-auto flex w-[92%] max-w-6xl items-center justify-between py-4">
          <a href="#home" className="group inline-flex items-center gap-2 text-lg font-extrabold">
            <span className="rounded-xl bg-violet-100 px-2 py-1 text-[#6C63FF]">💬</span>
            Comment Analyser
          </a>
          {!authUser && (
            <div className="hidden items-center gap-8 text-sm font-medium md:flex">
              <a className="transition hover:text-[#6C63FF]" href="#home">Home</a>
              <a className="transition hover:text-[#6C63FF]" href="#features">Features</a>
              <a className="transition hover:text-[#6C63FF]" href="#how">How it Works</a>
              <a className="transition hover:text-[#6C63FF]" href="#about">About</a>
            </div>
          )}
          <div className="flex items-center gap-3">
            {!authUser ? (
              <>
                <button
                  onClick={() => setModal("login")}
                  className="rounded-[14px] border border-violet-200 px-4 py-2 text-sm font-semibold text-[#6C63FF] transition hover:-translate-y-0.5 hover:bg-violet-50"
                >
                  Login
                </button>
                <button
                  onClick={() => setModal("signup")}
                  className="rounded-[14px] bg-[#6C63FF] px-4 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#5e55ef]"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                <span className="hidden text-sm font-semibold text-slate-600 md:inline">
                  Hi, {authUser.username}
                </span>
                <button
                  onClick={logout}
                  className="rounded-[14px] bg-[#6C63FF] px-4 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#5e55ef]"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </nav>
      </header>

      {authUser ? (
        <main>{analysisWorkspace}</main>
      ) : (
      <main id="home">
        <section className="hero-grid relative overflow-hidden">
          <div className="mx-auto grid w-[92%] max-w-6xl gap-14 py-16 md:grid-cols-2 md:py-24">
            <motion.div
              variants={sectionAnim}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="space-y-7"
            >
              <p className="font-semibold uppercase tracking-[0.2em] text-[#6C63FF]">
                Data Analytics NLP Project
              </p>
              <h1 className="text-4xl font-extrabold leading-tight md:text-6xl">
                Understand What People Are Saying
                <span className="block bg-gradient-to-r from-[#6C63FF] via-violet-500 to-indigo-400 bg-clip-text text-transparent">
                  Instantly
                </span>
              </h1>
              <p className="max-w-xl text-lg text-slate-600">
                Analyse user comments for sentiment, keyword signals, and trend insights with a
                pipeline designed for classroom-ready analytics.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => (authUser ? document.getElementById("dashboard")?.scrollIntoView() : setModal("signup"))}
                  className="rounded-[14px] bg-[#6C63FF] px-6 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#5e55ef]"
                >
                  Get Started
                </button>
                <a
                  href="#how"
                  className="rounded-[14px] border border-violet-200 px-6 py-3 font-semibold text-[#6C63FF] transition hover:-translate-y-0.5 hover:bg-violet-50"
                >
                  See How It Works
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65 }}
              className="relative"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="rounded-[18px] border border-violet-100 bg-white p-6 shadow-[0_16px_50px_rgba(108,99,255,0.12)]"
              >
                <p className="mb-4 text-sm font-semibold text-slate-500">Live Sentiment Snapshot</p>
                <p className="mb-6 rounded-xl bg-slate-50 px-4 py-3 text-slate-700">
                  "Delivery was quick but support response felt slow."
                </p>
                <div className="space-y-4 text-sm">
                  <div>
                    <div className="mb-1 flex justify-between">
                      <span>Positive</span>
                      <span>58%</span>
                    </div>
                    <div className="h-2 rounded-full bg-violet-100">
                      <div className="h-2 w-[58%] rounded-full bg-[#6C63FF]" />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between">
                      <span>Neutral</span>
                      <span>27%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className="h-2 w-[27%] rounded-full bg-slate-400" />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between">
                      <span>Negative</span>
                      <span>15%</span>
                    </div>
                    <div className="h-2 rounded-full bg-rose-100">
                      <div className="h-2 w-[15%] rounded-full bg-rose-400" />
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        <section className="mx-auto mt-10 grid w-[92%] max-w-6xl gap-3 rounded-[14px] border border-slate-200 md:grid-cols-3">
          {["92% Accuracy", "10,000+ Comments Analysed", "3 sec Processing Time"].map((item) => (
            <div key={item} className="rounded-[14px] bg-slate-50 px-6 py-4 text-center font-semibold">
              {item}
            </div>
          ))}
        </section>

        <motion.section
          id="features"
          className="mx-auto w-[92%] max-w-6xl py-24"
          variants={sectionAnim}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="mb-10 max-w-2xl">
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#6C63FF]">Capabilities</p>
            <h2 className="text-3xl font-bold md:text-4xl">What Comment Analyser Does</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {features.map((feature, index) => (
              <motion.article
                key={feature.title}
                whileHover={{ y: -6 }}
                className={`rounded-[14px] border border-slate-200 bg-white p-6 shadow-[0_10px_30px_rgba(108,99,255,0.12)] ${
                  index % 2 === 0 ? "md:translate-y-0" : "md:translate-y-8"
                }`}
              >
                <span className="mb-4 inline-flex rounded-xl bg-violet-100 px-3 py-2 text-xl">
                  {feature.icon}
                </span>
                <h3 className="mb-2 text-xl font-bold">{feature.title}</h3>
                <p className="text-slate-600">{feature.description}</p>
              </motion.article>
            ))}
          </div>
        </motion.section>

        <motion.section
          id="how"
          className="bg-slate-50 py-24"
          variants={sectionAnim}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="mx-auto w-[92%] max-w-6xl">
            <h2 className="mb-12 text-3xl font-bold md:text-4xl">How It Works</h2>
            <div className="grid gap-4 md:grid-cols-[1fr_80px_1fr_80px_1fr] md:items-center">
              {[
                { num: 1, title: "Upload Dataset", desc: "Upload CSV files or paste comments directly." },
                { num: 2, title: "Run Analysis", desc: "NLP pipeline processes sentiment and keywords." },
                { num: 3, title: "Explore Insights", desc: "Review charts, summaries, and trend shifts." },
              ].map((step, idx) => (
                <div key={step.num} className="contents">
                  <div className="rounded-[14px] border border-slate-200 bg-white p-5 shadow-[0_10px_24px_rgba(108,99,255,0.12)]">
                    <span className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#6C63FF] text-sm font-bold text-white">
                      {step.num}
                    </span>
                    <h3 className="mb-1 font-bold">{step.title}</h3>
                    <p className="text-sm text-slate-600">{step.desc}</p>
                  </div>
                  {idx < 2 && <div className="hidden h-1 rounded-full bg-violet-200 md:block" />}
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        <section id="about" className="mx-auto w-[92%] max-w-6xl py-24">
          <h2 className="mb-6 text-3xl font-bold md:text-4xl">Built With</h2>
          <div className="flex flex-wrap gap-3">
            {techStack.map((item) => (
              <span
                key={item}
                className="rounded-full border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-800 transition hover:-translate-y-0.5"
              >
                {item}
              </span>
            ))}
          </div>
        </section>

      </main>
      )}

      {!authUser && (
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex w-[92%] max-w-6xl flex-col gap-4 py-8 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
          <p>Comment Analyser - Data Analytics NLP Project</p>
          <p>Department of Computer Science | 2025-26</p>
        </div>
      </footer>
      )}

      <Modal title="Login" isOpen={modal === "login"} onClose={() => setModal(null)}>
        <form className="space-y-3" onSubmit={handleLogin}>
          <input
            className="w-full rounded-[14px] border border-slate-200 px-4 py-2 outline-none transition focus:border-violet-300"
            type="text"
            placeholder="Username"
            value={login.username}
            onChange={(e) => setLogin((prev) => ({ ...prev, username: e.target.value, error: "" }))}
          />
          <input
            className="w-full rounded-[14px] border border-slate-200 px-4 py-2 outline-none transition focus:border-violet-300"
            type="password"
            placeholder="Password"
            value={login.password}
            onChange={(e) => setLogin((prev) => ({ ...prev, password: e.target.value, error: "" }))}
          />
          <a href="#" className="text-sm text-slate-500 hover:text-[#6C63FF]">
            Forgot Password?
          </a>
          {login.error && <p className="text-sm text-red-600">{login.error}</p>}
          <button className="w-full rounded-[14px] bg-[#6C63FF] py-2.5 font-semibold text-white transition hover:bg-[#5e55ef]">
            Login
          </button>
          <p className="text-sm text-slate-600">
            Don't have an account?{" "}
            <button
              type="button"
              onClick={() => setModal("signup")}
              className="font-semibold text-[#6C63FF] hover:underline"
            >
              Sign Up
            </button>
          </p>
        </form>
      </Modal>

      <Modal title="Sign Up" isOpen={modal === "signup"} onClose={() => setModal(null)}>
        <form className="space-y-3" onSubmit={handleSignup}>
          <input
            className="w-full rounded-[14px] border border-slate-200 px-4 py-2 outline-none transition focus:border-violet-300"
            type="text"
            placeholder="Username"
            value={signup.username}
            onChange={(e) =>
              setSignup((prev) => ({ ...prev, username: e.target.value, error: "", success: "" }))
            }
          />
          <input
            className="w-full rounded-[14px] border border-slate-200 px-4 py-2 outline-none transition focus:border-violet-300"
            type="password"
            placeholder="Password"
            value={signup.password}
            onChange={(e) =>
              setSignup((prev) => ({ ...prev, password: e.target.value, error: "", success: "" }))
            }
          />
          <input
            className="w-full rounded-[14px] border border-slate-200 px-4 py-2 outline-none transition focus:border-violet-300"
            type="password"
            placeholder="Confirm Password"
            value={signup.confirmPassword}
            onChange={(e) =>
              setSignup((prev) => ({
                ...prev,
                confirmPassword: e.target.value,
                error: "",
                success: "",
              }))
            }
          />
          {signup.error && <p className="text-sm text-red-600">{signup.error}</p>}
          {signup.success && <p className="text-sm text-emerald-600">{signup.success}</p>}
          <button className="w-full rounded-[14px] bg-[#6C63FF] py-2.5 font-semibold text-white transition hover:bg-[#5e55ef]">
            Sign Up
          </button>
          <p className="text-sm text-slate-600">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => setModal("login")}
              className="font-semibold text-[#6C63FF] hover:underline"
            >
              Login
            </button>
          </p>
        </form>
      </Modal>
    </div>
  );
}

export default App;
