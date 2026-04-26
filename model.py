"""
=============================================================
  model.py — ML Pipeline
  Contains:
    • preprocess_text()  — text cleaning
    • get_sample_data()  — built-in labeled dataset
    • train_model()      — TF-IDF + Logistic Regression
    • predict_sentiment() — inference function
=============================================================
"""

import re
import string
import numpy as np
import pandas as pd

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

# Optional: uncomment if you have NLTK installed
# import nltk
# from nltk.corpus import stopwords
# nltk.download("stopwords", quiet=True)
# STOP_WORDS = set(stopwords.words("english"))

# Manual stopword list (no NLTK dependency needed)
STOP_WORDS = {
    "i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you", "your",
    "yours", "yourself", "yourselves", "he", "him", "his", "himself", "she",
    "her", "hers", "herself", "it", "its", "itself", "they", "them", "their",
    "theirs", "themselves", "what", "which", "who", "whom", "this", "that",
    "these", "those", "am", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "having", "do", "does", "did", "doing", "a", "an",
    "the", "and", "but", "if", "or", "because", "as", "until", "while", "of",
    "at", "by", "for", "with", "about", "against", "between", "into", "through",
    "during", "before", "after", "above", "below", "to", "from", "up", "down",
    "in", "out", "on", "off", "over", "under", "again", "further", "then",
    "once", "here", "there", "when", "where", "why", "how", "all", "both",
    "each", "few", "more", "most", "other", "some", "such", "no", "nor",
    "not", "only", "own", "same", "so", "than", "too", "very", "s", "t",
    "can", "will", "just", "don", "should", "now", "d", "ll", "m", "o",
    "re", "ve", "y", "ain", "aren", "couldn", "didn", "doesn", "hadn",
    "hasn", "haven", "isn", "ma", "mightn", "mustn", "needn", "shan",
    "shouldn", "wasn", "weren", "won", "wouldn"
}


# ─── Text Preprocessing ───────────────────────────────────────────────────────

def preprocess_text(text: str) -> str:
    """
    Clean and normalize raw text for ML input.

    Steps:
      1. Lowercase everything
      2. Remove URLs
      3. Remove punctuation & special characters
      4. Tokenize by splitting on whitespace
      5. Remove stopwords
      6. Rejoin tokens into a clean string

    Args:
        text (str): Raw input text

    Returns:
        str: Cleaned text ready for vectorization
    """
    # 1. Lowercase
    text = text.lower()

    # 2. Remove URLs (http/https/www links)
    text = re.sub(r"http\S+|www\S+", "", text)

    # 3. Remove punctuation and special characters (keep letters and spaces)
    text = re.sub(r"[^a-z\s]", "", text)

    # 4. Tokenize
    tokens = text.split()

    # 5. Remove stopwords and very short words
    tokens = [t for t in tokens if t not in STOP_WORDS and len(t) > 2]

    # 6. Rejoin
    return " ".join(tokens)


# ─── Sample Dataset ───────────────────────────────────────────────────────────

def get_sample_data() -> pd.DataFrame:
    """
    Returns a balanced labeled dataset of social media comments.
    Each row: (comment, label)  →  label ∈ {Positive, Negative, Neutral}

    To use your own dataset:
        df = pd.read_csv("your_dataset.csv")  # must have 'comment' and 'label' columns
        return df
    """
    data = [
        # ── Positive ─────────────────────────────────────────────────────────
        ("This product is absolutely amazing! Best purchase I've ever made.", "Positive"),
        ("I love this app, it makes my life so much easier!", "Positive"),
        ("Fantastic service, the team was super helpful and friendly.", "Positive"),
        ("Outstanding quality and fast delivery, highly recommend!", "Positive"),
        ("Best movie I've watched in years. A masterpiece!", "Positive"),
        ("I'm so happy with this purchase, exceeded my expectations.", "Positive"),
        ("Incredible customer support, they resolved my issue immediately.", "Positive"),
        ("This is exactly what I needed. Works perfectly!", "Positive"),
        ("The food was delicious, we will definitely come back!", "Positive"),
        ("Wonderful experience, everything was smooth and efficient.", "Positive"),
        ("Great product at a great price. Very satisfied!", "Positive"),
        ("Absolutely loved it! Five stars without hesitation.", "Positive"),
        ("The team was professional and the results were perfect.", "Positive"),
        ("Super easy to set up and use. Very impressed!", "Positive"),
        ("Top-notch quality. I'm genuinely impressed.", "Positive"),
        ("Had an amazing time. Would highly recommend to everyone.", "Positive"),
        ("Finally a product that does exactly what it promises!", "Positive"),
        ("Love the design, love the features. Just brilliant.", "Positive"),
        ("Very happy with the outcome. Totally worth every penny.", "Positive"),
        ("Brilliant app! Clean, fast, and does everything I need.", "Positive"),

        # ── Negative ─────────────────────────────────────────────────────────
        ("Terrible experience. The product broke after one day.", "Negative"),
        ("Worst customer service I have ever encountered.", "Negative"),
        ("Complete waste of money. Very disappointed.", "Negative"),
        ("The delivery was extremely late and the item was damaged.", "Negative"),
        ("Never buying from this store again. Awful quality.", "Negative"),
        ("This app crashes constantly. Totally unusable.", "Negative"),
        ("The food was cold and tasteless. Very unhappy.", "Negative"),
        ("I feel completely cheated. This product is a scam.", "Negative"),
        ("Horrible packaging, item arrived broken.", "Negative"),
        ("Awful. Nothing works as advertised.", "Negative"),
        ("I regret this purchase. Save your money and avoid this.", "Negative"),
        ("Customer support was rude and unhelpful.", "Negative"),
        ("The worst product I have ever used in my life.", "Negative"),
        ("So disappointing. Expected much better quality.", "Negative"),
        ("Do not waste your time or money on this garbage.", "Negative"),
        ("Faulty item, poor packaging, and no response from seller.", "Negative"),
        ("The software is full of bugs and very frustrating to use.", "Negative"),
        ("Disgusting behavior from staff. Never coming back.", "Negative"),
        ("Overpriced and underdelivered. Extremely dissatisfied.", "Negative"),
        ("Disaster from start to finish. Totally unreliable.", "Negative"),

        # ── Neutral ──────────────────────────────────────────────────────────
        ("The package arrived today.", "Neutral"),
        ("I ordered the product last week.", "Neutral"),
        ("The app was updated to version 3.0.", "Neutral"),
        ("There are four colors available.", "Neutral"),
        ("The delivery took five business days.", "Neutral"),
        ("The item weighs 500 grams.", "Neutral"),
        ("The store opens at 9am and closes at 6pm.", "Neutral"),
        ("I used the product for the first time yesterday.", "Neutral"),
        ("The instructions are included in the box.", "Neutral"),
        ("They offer two subscription plans.", "Neutral"),
        ("The software requires Windows 10 or later.", "Neutral"),
        ("I read the documentation before installing.", "Neutral"),
        ("The event will be held on Saturday.", "Neutral"),
        ("The product comes in three sizes.", "Neutral"),
        ("I contacted support about my account.", "Neutral"),
        ("The restaurant is located downtown.", "Neutral"),
        ("I returned the item using the provided label.", "Neutral"),
        ("The meeting is scheduled for next Monday.", "Neutral"),
        ("They sent me a confirmation email.", "Neutral"),
        ("The trial period lasts 14 days.", "Neutral"),
    ]

    df = pd.DataFrame(data, columns=["comment", "label"])
    return df


# ─── Model Training ───────────────────────────────────────────────────────────

def train_model():
    """
    Build and train a TF-IDF + Logistic Regression sentiment classifier.

    Pipeline:
      1. Load sample data
      2. Preprocess all comments
      3. Encode labels (Positive → 2, Neutral → 1, Negative → 0)
      4. TF-IDF vectorization (unigrams + bigrams)
      5. Train Logistic Regression
      6. Print classification report on test split

    Returns:
        tuple: (trained_model, fitted_vectorizer, label_encoder)
    """
    # 1. Load data
    df = get_sample_data()

    # 2. Preprocess
    df["cleaned"] = df["comment"].apply(preprocess_text)

    # 3. Encode labels
    le = LabelEncoder()
    y = le.fit_transform(df["label"])   # Negative=0, Neutral=1, Positive=2

    # 4. TF-IDF Vectorization
    #    - ngram_range=(1,2)  → unigrams and bigrams captured
    #    - max_features=5000  → top 5000 terms by TF-IDF score
    #    - sublinear_tf=True  → apply log to term frequencies (helps with common words)
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=5000,
        sublinear_tf=True
    )
    X = vectorizer.fit_transform(df["cleaned"])

    # 5. Train / Test split (80/20)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # 6. Logistic Regression
    #    - C=1.0              → regularization strength
    #    - max_iter=500       → enough iterations to converge
    #    - class_weight='balanced' → handles any class imbalance
    clf = LogisticRegression(C=1.0, max_iter=500, class_weight="balanced")
    clf.fit(X_train, y_train)

    # Print evaluation metrics (visible in terminal when running streamlit)
    print("\nModel Evaluation on Test Set")
    y_pred = clf.predict(X_test)
    print(classification_report(y_test, y_pred, target_names=le.classes_))

    return clf, vectorizer, le


# ─── Prediction ───────────────────────────────────────────────────────────────

def predict_sentiment(comment: str, model, vectorizer, label_encoder) -> dict:
    """
    Predict the sentiment label and confidence score for a single comment.

    Args:
        comment (str): Raw user input text
        model: Trained Logistic Regression classifier
        vectorizer: Fitted TF-IDF vectorizer
        label_encoder: Fitted LabelEncoder for class names

    Returns:
        dict: {
            "comment": original text,
            "cleaned_text": preprocessed text,
            "label": "Positive" | "Negative" | "Neutral",
            "score": float (confidence of predicted class),
            "probabilities": {"Positive": p1, "Negative": p2, "Neutral": p3}
        }
    """
    # Preprocess the input
    cleaned = preprocess_text(comment)

    # Vectorize using the fitted TF-IDF
    X = vectorizer.transform([cleaned])

    # Predict class and probabilities
    pred_idx = model.predict(X)[0]
    proba    = model.predict_proba(X)[0]

    # Decode label
    label = label_encoder.inverse_transform([pred_idx])[0]

    # Build probability dict for all classes
    prob_dict = {
        label_encoder.inverse_transform([i])[0]: float(p)
        for i, p in enumerate(proba)
    }

    # Confidence = probability of the predicted class
    confidence = float(proba[pred_idx])

    return {
        "comment":       comment,
        "cleaned_text":  cleaned,
        "label":         label,
        "score":         confidence,
        "probabilities": prob_dict
    }
