from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
from model import train_model, predict_sentiment

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend requests

print("Loading model...")
train_model()
print("Model loaded and ready!")

@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json()
    if not data or "comment" not in data:
        return jsonify({"error": "No comment provided"}), 400
    
    comment = data["comment"]
    result = predict_sentiment(comment)
    return jsonify(result)

@app.route("/predict_batch", methods=["POST"])
def predict_batch():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    
    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No selected file"}), 400
    
    if not file.filename.endswith(".csv"):
        return jsonify({"error": "File must be a CSV"}), 400

    try:
        df = pd.read_csv(file)
        
        # Determine which column to use for text
        text_col = None
        for col in df.columns:
            if "text" in col.lower() or "comment" in col.lower():
                text_col = col
                break
        
        # If no obvious column is found, use the first column
        if not text_col:
            text_col = df.columns[0]
            
        comments = df[text_col].dropna().astype(str).tolist()
        
        pos_count = 0
        neg_count = 0
        neu_count = 0
        
        for c in comments:
            res = predict_sentiment(c)
            label = res["label"]
            if label == "Positive":
                pos_count += 1
            elif label == "Negative":
                neg_count += 1
            else:
                neu_count += 1
                
        total = pos_count + neg_count + neu_count
        return jsonify({
            "total": total,
            "positive": pos_count,
            "negative": neg_count,
            "neutral": neu_count
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(port=5000, debug=True)
