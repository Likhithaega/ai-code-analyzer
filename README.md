# 🚀 AI Code Analyzer (VS Code Extension + Flask + AI)

An AI-powered VS Code extension that analyzes code and provides intelligent improvements, suggestions, and fixes using LLMs.

---

## ✨ Features

* 🔍 Analyze selected code or full file
* 💡 AI-generated suggestions and improvements
* 🚀 Apply fixes directly in the editor
* 📋 Copy improved code instantly
* 🌍 Multi-language support (Python, JavaScript, Java, C++, etc.)

---

## 🛠️ Tech Stack

* **Frontend:** VS Code Extension (TypeScript)
* **Backend:** Flask (Python)
* **AI:** LLM API (Groq / OpenAI-compatible)

---

## ⚙️ How It Works

1. Select code in VS Code
2. Right-click → **Analyze Code**
3. Backend sends code to AI model
4. AI returns:

   * Message
   * Summary
   * Errors
   * Suggestions
   * Improved Code
5. Apply fix instantly 🚀

---

## ▶️ Setup Instructions

### 🔹 Backend (Flask)

```bash
cd flask-backend
pip install -r requirements.txt
python app.py
```

### 🔹 Extension

```bash
cd vscode-extension
npm install
npm run compile
Press F5
```

---

## 🎯 Demo Flow

* Select code
* Analyze using AI
* View suggestions
* Apply fix instantly

(Add GIF or screenshots here)

---

## 🔒 Environment Variables

Create `.env` file:

```env
GROQ_API_KEY=your_api_key_here
```

---

## 🚀 Future Improvements

* Syntax highlighting in webview
* Git diff view for changes
* Local AI model support
* Performance optimizations

---

## 💼 Why This Project?

This project demonstrates:

* Full-stack development (Frontend + Backend)
* AI/LLM integration
* VS Code Extension API usage
* Real-world developer tooling

---

## 📌 Author

**Likhitha**

---
