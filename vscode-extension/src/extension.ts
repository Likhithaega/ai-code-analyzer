import * as vscode from 'vscode';
// A typed interface to ensure structured handling of AI responses.
interface AIResponse {
    message: string;
    summary?: string;
    errors_explained?: string;
    suggestions?: string;
    improved_code?: string;
}

// Helper to escape HTML to avoid breaking webview
function escapeHtml(str: string) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

export function activate(context: vscode.ExtensionContext) {
    const disposable = vscode.commands.registerCommand(
        'vscode-extension.analyzeCode',
        async () => {
            const editor = vscode.window.activeTextEditor;

            if (!editor) {
                vscode.window.showErrorMessage("No active editor open.");
                return;
            }

            //  Get selected code, fallback to entire document
            const selection = editor.selection;
            const code = selection.isEmpty ? editor.document.getText() : editor.document.getText(selection);

            const panel = vscode.window.createWebviewPanel(
                'aiCodeAnalysis',
                'AI Code Analyzer',
                vscode.ViewColumn.Beside,
                { enableScripts: true }
            );

            // Optional loading message
            panel.webview.html = `<h3>Analyzing code... ⏳</h3>`;

            try {
                const response = await fetch('http://127.0.0.1:5000/analyze', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        language: editor.document.languageId,
                        code: code
                    })
                });

                const data = (await response.json()) as AIResponse;

                // Listen for Apply Fix button
                panel.webview.onDidReceiveMessage(
                    async (message) => {
                        if (message.command === 'applyFix') {
                            const improvedCode = message.code;
                            if (!editor) {
                                return;
                            }

                            const range = selection.isEmpty
                                ? new vscode.Range(
                                      editor.document.positionAt(0),
                                      editor.document.positionAt(editor.document.getText().length)
                                  )
                                : selection;

                            await editor.edit((editBuilder) => {
                                editBuilder.replace(range, improvedCode);
                            });

                            vscode.window.showInformationMessage("✅ Code updated with AI fix!");
                        }
                    },
                    undefined,
                    context.subscriptions
                );

                const escapedMessage = escapeHtml(data.message || "No message provided.");
                const escapedSummary = data.summary ? escapeHtml(data.summary) : "";
                const escapedErrors = data.errors_explained ? escapeHtml(data.errors_explained) : "";
                const escapedSuggestions = data.suggestions ? escapeHtml(data.suggestions) : "";
                const improvedCode = data.improved_code || "";

                // Webview HTML
                panel.webview.html = `
                    <html>
                    <body style="font-family:sans-serif;padding:10px;">

                    <h2>AI Code Analysis ✅</h2>

                    <p><strong>Message:</strong><br>${escapedMessage}</p>

                    ${escapedSummary ? `<h3>Summary</h3><p>${escapedSummary}</p>` : '<p><em>No summary provided by AI.</em></p>'}

                    ${escapedErrors ? `
                        <h3>Errors Explained</h3>
                        <pre style="background:#1e1e1e;color:#d4d4d4;padding:10px;border-radius:5px;">
${escapedErrors}
                        </pre>` : ''}

                    ${escapedSuggestions ? `
                        <h3>Suggestions</h3>
                        <ul>
                            ${escapedSuggestions
                                .split(/[\n\.]+/)
                                .filter(s => s.trim() !== "")
                                .map(s => `<li>${s.trim()}</li>`)
                                .join("")}
                        </ul>` : ''}

                    ${improvedCode ? `
                        <h3>Improved Code</h3>
                        <pre style="background:#1e1e1e;color:#d4d4d4;padding:10px;border-radius:5px;">
${escapeHtml(improvedCode)}
                        </pre>

                        <button onclick="applyFix()" 
                                style="margin-top:5px;padding:8px 12px;background:#007acc;color:white;border:none;border-radius:5px;cursor:pointer;">
                            🚀 Apply Fix
                        </button>

                        <button onclick="copyCode()" 
                                style="margin-top:5px;padding:8px 12px;background:#28a745;color:white;border:none;border-radius:5px;cursor:pointer;">
                            📋 Copy Code
                        </button>

                        <script>
                            const vscode = acquireVsCodeApi();

                            function applyFix() {
                                vscode.postMessage({
                                    command: 'applyFix',
                                    code: ${JSON.stringify(improvedCode)}
                                });
                            }

                            function copyCode() {
                                navigator.clipboard.writeText(${JSON.stringify(improvedCode)});
                                alert("✅ Code copied to clipboard!");
                            }
                        </script>
                    ` : ''}

                    </body>
                    </html>
                `;
            } catch (error) {
                panel.webview.html = `
                    <p style="color:red;">
                    Cannot connect to backend ❌<br>
                    Make sure Flask server is running.
                    </p>
                `;
                console.error(error);
            }
        }
    );

    context.subscriptions.push(disposable);
}

export function deactivate() {}