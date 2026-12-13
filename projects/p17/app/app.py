

from flask import Flask, render_template, request
import pandas as pd

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/inventory")
def inventory():
    return render_template("inventory.html")

@app.route("/results", methods=["GET", "POST"])
def results():
    if request.method == "POST":
        file = request.files.get("file")

        if file is None or file.filename == "":
            return "Please select a file."

        filename = file.filename.lower()

        if filename.endswith(".csv"):
            data = pd.read_csv(file, comment="#")

        else:
            data = pd.read_excel(file)

        # Calculate the mean score for each domain
        scores = (
            data.groupby("domain")["scored"]
            .mean()
            .reset_index()
        )
        
        scores.columns = ["Domain", "Mean Score"]
        
        # Prepare data for the chart
        domain_labels = scores["Domain"].tolist()
        domain_scores = scores["Mean Score"].tolist()
        
        # Calculate overall mean
        overall_mean = data["scored"].mean()

        # Display results
        return render_template(
            "results.html",
            scores=scores.to_html(index=False, float_format="%.2f"),
            overall_mean=round(overall_mean, 2),
            data=data.to_html(index=False),
            domain_labels=domain_labels,
            domain_scores=domain_scores
        )

    return render_template("results.html")

if __name__ == "__main__":
    app.run(debug=True)

