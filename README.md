# 💬 Sentiment Analyzer — Social Media Comments

A beginner-friendly Machine Learning project that classifies social media comments
as **Positive**, **Negative**, or **Neutral** using TF-IDF + Logistic Regression,
with a beautiful Streamlit UI.

---

## 📁 Project Structure

```
sentiment_app/
├── app.py            ← Streamlit UI (run this)
├── model.py          ← ML pipeline (preprocessing, training, prediction)
├── requirements.txt  ← Python dependencies
└── README.md         ← This file
```

---

## ⚙️ Step-by-Step Setup

### Step 1 — Create a virtual environment (recommended)

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

### Step 2 — Install dependencies

```bash
pip install -r requirements.txt
```

### Step 3 — Run the Streamlit app

```bash
streamlit run app.py
```

Your browser will automatically open at `http://localhost:8501`.

---

## 🧠 How It Works

### 1. Text Preprocessing (`preprocess_text`)
- Convert to lowercase
- Remove URLs
- Strip punctuation & special characters
- Tokenize (split into words)
- Remove stopwords (common words like "the", "is", "and")

### 2. TF-IDF Vectorization
- Converts text into a numerical matrix
- Captures importance of words relative to the whole dataset
- Uses unigrams + bigrams (single words and two-word phrases)

### 3. Logistic Regression Classifier
- Trained on 60 labeled social media comments
- Outputs probabilities for each class: Positive / Negative / Neutral
- Confidence score = probability of the predicted class

### 4. Streamlit UI
- Type any comment → click Analyze
- See label, confidence score, and probability bars
- Pie chart of sentiment distribution across all analyzed comments
- Word cloud of most frequent terms

---

## 📊 Dataset

The project uses a built-in dataset of **60 labeled comments** (20 per class),
defined directly in `model.py` → `get_sample_data()`.

**To use your own CSV dataset:**

1. Prepare a CSV with two columns:

```
comment,label
"I love this product!",Positive
"Terrible service.",Negative
"The item arrived today.",Neutral
```

2. In `model.py`, replace the `get_sample_data()` return with:

```python
df = pd.read_csv("your_dataset.csv")
return df
```

**Recommended public datasets:**
- [Twitter Sentiment Analysis — Kaggle](https://www.kaggle.com/datasets/jp797498e/twitter-entity-sentiment-analysis)
- [Sentiment140 — Stanford](http://help.sentiment140.com/for-students)
- [Amazon Reviews — Kaggle](https://www.kaggle.com/datasets/bittlingmayer/amazonreviews)

---

## 📦 Required Libraries

| Library | Purpose |
|---|---|
| `streamlit` | Web UI framework |
| `scikit-learn` | TF-IDF, Logistic Regression, metrics |
| `pandas` | Data handling |
| `numpy` | Numerical operations |
| `matplotlib` | Pie chart visualization |
| `wordcloud` | Word cloud generation |

---

## 🔧 Customization Tips

- **Better accuracy**: Add more training data (200+ samples per class)
- **Different model**: Swap `LogisticRegression` for `MultinomialNB` (Naive Bayes)
- **NLTK stopwords**: Uncomment the NLTK block in `model.py` for richer stopword removal
- **Save model**: Use `pickle` to save/load the trained model to skip retraining
