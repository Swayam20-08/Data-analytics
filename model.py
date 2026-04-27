import re
from typing import Dict

# Optional NLTK import. The app will still work if NLTK is not installed.
try:
    import nltk
    from nltk.sentiment.vader import SentimentIntensityAnalyzer
except Exception:  # pragma: no cover - dependency may be absent on user machine
    nltk = None
    SentimentIntensityAnalyzer = None

POSITIVE_WORDS = {
    "good", "great", "excellent", "amazing", "awesome", "love", "best",
    "happy", "fantastic", "wonderful", "nice", "brilliant", "super", "perfect"
}
NEGATIVE_WORDS = {
    "bad", "worst", "terrible", "awful", "hate", "poor", "disappointed",
    "broken", "useless", "horrible", "disaster", "scam", "bug", "problem"
}


def _get_vader_analyzer():
    """Return initialized VADER analyzer if available, else None."""
    if nltk is None or SentimentIntensityAnalyzer is None:
        return None

    try:
        nltk.data.find("sentiment/vader_lexicon")
    except LookupError:
        nltk.download("vader_lexicon", quiet=True)

    try:
        return SentimentIntensityAnalyzer()
    except Exception:
        return None


sia = _get_vader_analyzer()

def preprocess_text(text: str) -> str:
    """
    Minimal preprocessing for VADER.
    VADER handles punctuation (like !) and capitalization (like LOVE) to boost scores,
    so we only remove URLs and do basic cleanup.
    """
    # Remove URLs
    text = re.sub(r"http\S+|www\S+", "", text)
    return text.strip()

def _fallback_scores(cleaned: str) -> Dict[str, float]:
    """
    Lightweight fallback scoring when NLTK is unavailable.
    """
    tokens = re.findall(r"[a-zA-Z']+", cleaned.lower())
    if not tokens:
        return {"pos": 0.0, "neu": 1.0, "neg": 0.0, "compound": 0.0}

    pos_count = sum(1 for token in tokens if token in POSITIVE_WORDS)
    neg_count = sum(1 for token in tokens if token in NEGATIVE_WORDS)
    total = len(tokens)

    pos = pos_count / total
    neg = neg_count / total
    neu = max(0.0, 1.0 - pos - neg)
    compound = pos - neg

    return {"pos": pos, "neu": neu, "neg": neg, "compound": compound}


def predict_sentiment(comment: str, model=None, vectorizer=None, label_encoder=None) -> dict:
    """
    Predict sentiment using NLTK VADER.
    VADER is pre-trained specifically for social media text.
    """
    cleaned = preprocess_text(comment)
    
    # Keep signature compatible with app.py even if model/vectorizer are unused.
    _ = (model, vectorizer, label_encoder)

    # Get scores from VADER if available, else use fallback heuristic.
    if sia is not None:
        scores = sia.polarity_scores(cleaned)
    else:
        scores = _fallback_scores(cleaned)
    
    comp = scores['compound']
    pos_score = scores['pos']
    neu_score = scores['neu']
    neg_score = scores['neg']
    
    # Determine label
    if comp >= 0.05:
        label = "Positive"
    elif comp <= -0.05:
        label = "Negative"
    else:
        label = "Neutral"
        
    # VADER pos/neu/neg sums to 1.0 (roughly representing proportion of text)
    # We use this directly for the frontend bars.
    # Confidence is roughly the dominant category or the compound magnitude mapping.
    
    prob_dict = {
        "Positive": pos_score,
        "Neutral": neu_score,
        "Negative": neg_score
    }
    
    # Normalize probabilities to ensure they sum to exactly 1.0 if VADER gives all zeros
    total = sum(prob_dict.values())
    if total == 0:
        prob_dict = {"Positive": 0.0, "Neutral": 1.0, "Negative": 0.0}
        confidence = 1.0
    else:
        confidence = max(prob_dict.values())
    
    return {
        "comment": comment,
        "cleaned_text": cleaned,
        "label": label,
        "score": confidence,
        "probabilities": prob_dict
    }

def train_model():
    """
    Deprecated when using VADER.
    VADER is already pre-trained!
    We just return None to keep compatibility with backend.py.
    """
    return None, None, None
