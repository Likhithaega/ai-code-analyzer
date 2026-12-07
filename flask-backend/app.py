from flask import Flask, request, jsonify
import requests
from dotenv import load_dotenv
import os
load_dotenv()
app = Flask(__name__)
#API KEY
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
MODEL_NAME = "openai/gpt-oss-20b"


# Normalize language names
def normalize_language(lang):
    mapping = {
        "javascript": "JavaScript",
        "typescript": "TypeScript",
        "python": "Python",
        "java": "Java",
        "cpp": "C++",
        "c": "C",
        "html": "HTML",
        "css": "CSS",
        "json": "JSON"
    }
    return mapping.get(lang.lower(), lang)


# Language-specific hints
def language_hint(language):
    hints = {
        "Python": "Follow PEP8 standards.",
        "JavaScript": "Use modern ES6+ syntax.",
        "Java": "Follow OOP best practices.",
        "C++": "Focus on memory safety.",
        "HTML": "Ensure semantic structure.",
        "CSS": "Use responsive design.",
    }
    return hints.get(language, "")


@app.route("/analyze", methods=["POST"])
def analyze():
    try:
        data = request.get_json(force=True)
        if not data:
            return jsonify({"error": "No JSON data provided"}), 400

        code = data.get("code", "")
        raw_lang = data.get("language") or "plaintext"
        language = normalize_language(raw_lang)

        if not code.strip():
            return jsonify({"error": "Code is empty"}), 400

        hint = language_hint(language)

        # Prompt
        prompt = f"""
You are an expert {language} programmer.

{hint}

Analyze the code and respond EXACTLY like this:

MESSAGE:
SUMMARY:
ERRORS_EXPLAINED:
SUGGESTIONS:
IMPROVED_CODE:

IMPORTANT:
- Return ONLY raw code in IMPROVED_CODE
- DO NOT include language name or ``` blocks
- DO NOT add explanation after code

Code:
{code}
"""

        headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": MODEL_NAME,
            "messages": [
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.3,
            "max_tokens": 1200
        }

        response = requests.post(
            GROQ_API_URL,
            headers=headers,
            json=payload,
            timeout=30
        )

        if response.status_code != 200:
            print("FULL ERROR:", response.text)
            return jsonify({"success": False, "error": response.text}), 500

        result = response.json()
        ai_text = result["choices"][0]["message"]["content"]
        print("RAW AI RESPONSE:\n", ai_text)

        #  Parse response
        sections = ["MESSAGE", "SUMMARY", "ERRORS_EXPLAINED", "SUGGESTIONS", "IMPROVED_CODE"]
        parsed = {}

        for i, sec in enumerate(sections):
            label = sec + ":"
            alt_label = "**" + sec + ":**"

            start = ai_text.find(label)
            if start == -1:
                start = ai_text.find(alt_label)
                if start != -1:
                    start += len(alt_label)
            else:
                start += len(label)

            if start != -1:
                if i + 1 < len(sections):
                    next_label = sections[i + 1] + ":"
                    next_alt = "**" + sections[i + 1] + ":**"
                    end = ai_text.find(next_label, start)
                    if end == -1:
                        end = ai_text.find(next_alt, start)
                    if end == -1:
                        end = len(ai_text)
                else:
                    end = len(ai_text)
                parsed[sec.lower()] = ai_text[start:end].strip()
            else:
                parsed[sec.lower()] = "Not available"

        #  Clean improved_code
        if parsed.get("improved_code"):
            code_block = parsed["improved_code"]
            # Remove markdown blocks and language names
            for lang_block in ["```python", "```javascript", "```java", "```c++", "```c", "```"]:
                code_block = code_block.replace(lang_block, "")
            lines = code_block.split("\n")
            if lines and lines[0].strip().lower() in ["python", "javascript", "java", "c++", "c"]:
                lines = lines[1:]
            code_block = "\n".join(lines).strip()
            # Remove explanation after code
            if "\n\n" in code_block:
                code_block = code_block.split("\n\n")[0]
            parsed["improved_code"] = code_block

        #  Final cleanup
        for key in parsed:
            if isinstance(parsed[key], str):
                parsed[key] = parsed[key].strip()

        return jsonify({
            "success": True,
            "message": parsed["message"],
            "summary": parsed["summary"],
            "errors_explained": parsed["errors_explained"],
            "suggestions": parsed["suggestions"],
            "improved_code": parsed["improved_code"]
        })

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "🚀 AI Code Analyzer API running"})


if __name__ == "__main__":
    app.run(debug=True)