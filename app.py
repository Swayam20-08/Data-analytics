"""
=============================================================
  Sentiment Analysis of Social Media Comments
  Author: Sentiment AI Project
  Description: Classifies user comments as Positive,
               Negative, or Neutral using ML (TF-IDF +
               Logistic Regression)
=============================================================
"""

import streamlit as st
import pandas as pd
import matplotlib.pyplot as plt
from wordcloud import WordCloud
from model import train_model, predict_sentiment, preprocess_text

# ─── Page Configuration ──────────────────────────────────────────────────────
st.set_page_config(
    page_title="Sentiment Analyzer",
    page_icon="💬",
    layout="wide",
    initial_sidebar_state="expanded"
)

# ─── Custom CSS Styling ───────────────────────────────────────────────────────
st.markdown("""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Inter:wght@300;400;600&display=swap');

    html, body, [class*="css"] {
        font-family: 'Inter', sans-serif;
    }
    h1, h2, h3 {
        font-family: 'Space Mono', monospace;
    }
    .stApp {
        background-color: #0f0f1a;
        color: #e0e0f0;
    }
    .result-card {
        padding: 20px 28px;
        border-radius: 12px;
        margin: 12px 0;
        font-family: 'Space Mono', monospace;
        font-size: 1.1rem;
        border-left: 6px solid;
    }
    .positive  { background: #0d2b1f; border-color: #00e676; color: #a5ffd6; }
    .negative  { background: #2b0d0d; border-color: #ff1744; color: #ffb3b3; }
    .neutral   { background: #1a1a2e; border-color: #7c83fd; color: #c5c7ff; }
    .score-bar {
        height: 8px; border-radius: 4px;
        background: linear-gradient(90deg, #7c83fd, #00e676);
        margin-top: 8px;
    }
    .comment-tag {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 20px;
        font-size: 0.75rem;
        font-weight: 600;
        margin-left: 8px;
        vertical-align: middle;
    }
    .tag-pos { background: #00e676; color: #002200; }
    .tag-neg { background: #ff1744; color: #fff; }
    .tag-neu { background: #7c83fd; color: #fff; }
</style>
""", unsafe_allow_html=True)


# ─── Login / Auth ─────────────────────────────────────────────────────────────
# NOTE: Replace these demo credentials with database-backed auth in production.
CREDENTIALS = {
    "Admin": {"admin": "admin123"},
    "User": {"user": "user123"},
}


def init_session_state():
    """Initialize authentication and app session keys."""
    if "authenticated" not in st.session_state:
        st.session_state.authenticated = False
    if "role" not in st.session_state:
        st.session_state.role = None
    if "username" not in st.session_state:
        st.session_state.username = None
    if "history" not in st.session_state:
        st.session_state.history = []   # list of {comment, label, score}


def show_login_page():
    """Render the landing page with Admin/User login."""
    st.markdown("# 🔐 Sentiment Analyzer Login")
    st.markdown("### Choose your login type to continue")
    st.markdown("---")

    role = st.radio("Login as", options=["Admin", "User"], horizontal=True)
    username = st.text_input("Username")
    password = st.text_input("Password", type="password")

    if st.button("Login", type="primary", use_container_width=True):
        allowed_users = CREDENTIALS.get(role, {})
        if allowed_users.get(username) == password:
            st.session_state.authenticated = True
            st.session_state.role = role
            st.session_state.username = username
            st.success(f"Welcome {username}! Logged in as {role}.")
            st.rerun()
        else:
            st.error("Invalid credentials. Please try again.")

    with st.expander("Demo credentials"):
        st.write("Admin -> username: `admin`, password: `admin123`")
        st.write("User -> username: `user`, password: `user123`")


# ─── Load / Train Model ───────────────────────────────────────────────────────
@st.cache_resource
def load_model():
    """Train and cache the ML model so it loads only once."""
    loaded_model, vectorizer, label_encoder = train_model()
    return loaded_model, vectorizer, label_encoder


# ─── Session State + Login Gate ───────────────────────────────────────────────
init_session_state()
if not st.session_state.authenticated:
    show_login_page()
    st.stop()

model, vectorizer, label_encoder = load_model()


# ─── Sidebar ──────────────────────────────────────────────────────────────────
with st.sidebar:
    st.markdown("## 👤 Account")
    st.write(f"Role: **{st.session_state.role}**")
    st.write(f"User: **{st.session_state.username}**")
    if st.button("🚪 Logout", use_container_width=True):
        st.session_state.authenticated = False
        st.session_state.role = None
        st.session_state.username = None
        st.session_state.history = []
        st.rerun()

    st.markdown("---")
    st.markdown("## ⚙️ Settings")
    show_preprocessing = st.checkbox("Show preprocessed text", value=False)
    show_probabilities = st.checkbox("Show all class probabilities", value=True)
    st.markdown("---")
    st.markdown("### 📊 Stats")
    st.metric("Total Comments Analyzed", len(st.session_state.history))
    if st.session_state.history:
        counts = pd.Series([h["label"] for h in st.session_state.history]).value_counts()
        for label, count in counts.items():
            emoji = {"Positive": "🟢", "Negative": "🔴", "Neutral": "🔵"}.get(label, "⚪")
            st.write(f"{emoji} {label}: **{count}**")
    st.markdown("---")
    if st.button("🗑️ Clear History"):
        st.session_state.history = []
        st.rerun()


# ─── Main Title ───────────────────────────────────────────────────────────────
st.markdown("# 💬 Sentiment Analyzer")
st.markdown("*Classify social media comments using Machine Learning (TF-IDF + Logistic Regression)*")
st.markdown("---")


# ─── Input Section ────────────────────────────────────────────────────────────
col1, col2 = st.columns([2, 1])

with col1:
    user_comment = st.text_area(
        "📝 Enter a comment to analyze:",
        placeholder="Type your social media comment here...\ne.g. 'This product is absolutely amazing!'",
        height=120
    )

    # Batch input
    with st.expander("📋 Analyze multiple comments at once"):
        batch_text = st.text_area(
            "Enter one comment per line:",
            placeholder="Great service!\nTerrible experience.\nIt was okay I guess.",
            height=120
        )

with col2:
    st.markdown("### 💡 Example Comments")
    examples = [
        "I absolutely love this product!",
        "Worst experience ever, very disappointed.",
        "The package arrived on time.",
        "This is incredible, exceeded all my expectations!",
        "Never buying from here again.",
    ]
    for ex in examples:
        if st.button(f"→ {ex[:35]}...", key=ex):
            user_comment = ex


# ─── Analysis Button ─────────────────────────────────────────────────────────
analyze_btn = st.button("🔍 Analyze Sentiment", type="primary", use_container_width=True)

if analyze_btn:
    comments_to_analyze = []

    if user_comment.strip():
        comments_to_analyze.append(user_comment.strip())

    if batch_text.strip():
        for line in batch_text.strip().split("\n"):
            if line.strip() and line.strip() not in comments_to_analyze:
                comments_to_analyze.append(line.strip())

    if not comments_to_analyze:
        st.warning("⚠️ Please enter at least one comment to analyze.")
    else:
        st.markdown("---")
        st.markdown("### 📈 Analysis Results")

        for comment in comments_to_analyze:
            result = predict_sentiment(comment, model, vectorizer, label_encoder)
            st.session_state.history.append(result)

            label   = result["label"]
            score   = result["score"]
            probs   = result["probabilities"]
            cleaned = result["cleaned_text"]

            css_class = label.lower()
            tag_class  = f"tag-{css_class[:3]}"
            emoji = {"Positive": "🟢", "Negative": "🔴", "Neutral": "🔵"}[label]

            st.markdown(f"""
            <div class="result-card {css_class}">
                <strong>"{comment[:80]}{'...' if len(comment)>80 else ''}"</strong>
                <span class="comment-tag {tag_class}">{emoji} {label}</span>
                <div class="score-bar" style="width:{int(score*100)}%"></div>
                <small>Confidence: {score:.1%}</small>
            </div>
            """, unsafe_allow_html=True)

            if show_preprocessing and cleaned:
                st.caption(f"🔧 Preprocessed: `{cleaned}`")

            if show_probabilities:
                prob_cols = st.columns(3)
                labels_order = ["Positive", "Negative", "Neutral"]
                colors = ["#00e676", "#ff1744", "#7c83fd"]
                for i, (lbl, clr) in enumerate(zip(labels_order, colors)):
                    p = probs.get(lbl, 0)
                    prob_cols[i].metric(lbl, f"{p:.1%}")


# ─── Visualizations ───────────────────────────────────────────────────────────
if st.session_state.history:
    st.markdown("---")
    st.markdown("## 📊 Visualizations")

    df = pd.DataFrame(st.session_state.history)

    viz_col1, viz_col2 = st.columns(2)

    # ── Pie Chart ──────────────────────────────────────────────────────────
    with viz_col1:
        st.markdown("### Sentiment Distribution")
        counts = df["label"].value_counts()
        colors_map = {"Positive": "#00e676", "Negative": "#ff1744", "Neutral": "#7c83fd"}
        pie_colors = [colors_map.get(l, "#aaa") for l in counts.index]

        fig, ax = plt.subplots(figsize=(5, 5), facecolor="#0f0f1a")
        wedges, texts, autotexts = ax.pie(
            counts.values,
            labels=counts.index,
            autopct="%1.1f%%",
            colors=pie_colors,
            startangle=140,
            wedgeprops={"edgecolor": "#0f0f1a", "linewidth": 2}
        )
        for text in texts:
            text.set_color("#e0e0f0")
            text.set_fontsize(12)
        for at in autotexts:
            at.set_color("#0f0f1a")
            at.set_fontweight("bold")
        ax.set_facecolor("#0f0f1a")
        st.pyplot(fig)
        plt.close()

    # ── Word Cloud ─────────────────────────────────────────────────────────
    with viz_col2:
        st.markdown("### Word Cloud")
        all_text = " ".join([preprocess_text(h["comment"]) for h in st.session_state.history])

        if all_text.strip():
            wc = WordCloud(
                width=600, height=400,
                background_color="#0f0f1a",
                colormap="cool",
                max_words=80,
                prefer_horizontal=0.8
            ).generate(all_text)

            fig2, ax2 = plt.subplots(figsize=(6, 4), facecolor="#0f0f1a")
            ax2.imshow(wc, interpolation="bilinear")
            ax2.axis("off")
            ax2.set_facecolor("#0f0f1a")
            st.pyplot(fig2)
            plt.close()

    # ── History Table ──────────────────────────────────────────────────────
    st.markdown("### 📋 History")
    display_df = df[["comment", "label", "score"]].copy()
    display_df["score"] = display_df["score"].apply(lambda x: f"{x:.1%}")
    display_df.columns = ["Comment", "Sentiment", "Confidence"]
    st.dataframe(display_df, use_container_width=True, hide_index=True)
