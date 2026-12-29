document.addEventListener('DOMContentLoaded', function() {
    const themeBtn = document.getElementById('csThemeToggle');
    if (themeBtn) {
        const updateThemeBtn = () => {
            themeBtn.textContent = document.documentElement.classList.contains('dark-theme') ? '☀️ Light' : '🌙 Dark';
        };
        updateThemeBtn();
        themeBtn.addEventListener('click', function() {
            document.documentElement.classList.toggle('dark-theme');
            const isDark = document.documentElement.classList.contains('dark-theme');
            try { localStorage.setItem('cs_ui_dark_mode', isDark ? '1' : '0'); } catch(e) {}
            updateThemeBtn();
        });
    }
});
document.addEventListener('DOMContentLoaded', function() {
    'use strict';

    // 1. STATE MANAGEMENT
    let isCodeMode = false;
    let codeBuffer = "";
    let expression = "";
    let currentInput = "0";
    let tokens = [];
    let justCalculated = false;
    let waitingForOperand = false;
    let lastCalculatedResult = "0";

    const calcLcd = document.getElementById('calcLcd');
    const calcExprEl = document.getElementById('calcExpression');
    const calcResEl = document.getElementById('calcResult');
    const codeToggle = document.getElementById('codeModeToggle');
    const calcCasing = document.getElementById('mainCalcCasing');

    function updateDisplay() {
        if (isCodeMode) {
            calcExprEl.textContent = "CODE MODE ACTIVE";
            calcResEl.textContent = codeBuffer || "0";
            return;
        }
        calcExprEl.textContent = expression;
        calcResEl.textContent = currentInput;
    }

    // 2. THEME SWITCHER
    const themeButtons = document.querySelectorAll('.cs-theme-btn[data-theme]');
    themeButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            themeButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            const themeClass = this.getAttribute('data-theme');
            calcCasing.className = 'cs-calc-casing ' + themeClass;
            localStorage.setItem('cs_calc_theme', themeClass);
        });
    });

    const savedTheme = localStorage.getItem('cs_calc_theme');
    if (savedTheme) {
        const targetBtn = document.querySelector(`.cs-theme-btn[data-theme="${savedTheme}"]`);
        if (targetBtn) targetBtn.click();
    }

    document.getElementById('csCalcResetAll')?.addEventListener('click', function() {
        currentInput = "0";
        expression = "";
        tokens = [];
        codeBuffer = "";
        justCalculated = false;
        waitingForOperand = false;
        updateDisplay();
    });

    // 3. SCIENTIFIC MATH EVALUATOR
    function evaluateTokens(tokenList) {
        if (!tokenList || tokenList.length === 0) return 0;
        const values = [];
        const ops = [];
        const precedence = { '+': 1, '−': 1, '-': 1, '×': 2, '*': 2, '÷': 2, '/': 2 };

        function applyOp(op, b, a) {
            if (op === '+') return a + b;
            if (op === '−' || op === '-') return a - b;
            if (op === '×' || op === '*') return a * b;
            if (op === '÷' || op === '/') return b === 0 ? "Error" : a / b;
            return b;
        }

        for (let i = 0; i < tokenList.length; i++) {
            const token = tokenList[i];
            if (token in precedence) {
                while (ops.length > 0 && precedence[ops[ops.length - 1]] >= precedence[token]) {
                    const res = applyOp(ops.pop(), values.pop(), values.pop());
                    if (typeof res === 'string') return res;
                    values.push(res);
                }
                ops.push(token);
            } else {
                values.push(parseFloat(token));
            }
        }
        while (ops.length > 0) {
            const res = applyOp(ops.pop(), values.pop(), values.pop());
            if (typeof res === 'string') return res;
            values.push(res);
        }
        return values.length > 0 ? values[0] : 0;
    }

    if (!calcCasing) return;
    // 4. KEYPAD INTERACTION
    calcCasing.addEventListener('click', function(e) {
        const btn = e.target.closest('.k-btn');
        if (!btn) return;
        const action = btn.dataset.action;
        const val = btn.dataset.val;


            // CODE MODE LOGIC
            if (isCodeMode) {
                if (action === 'digit') {
                    codeBuffer += val;
                    calcResEl.textContent = codeBuffer;
                    if (codeBuffer === "0000") { window.location.href = "https://solvecalc.site/"; codeBuffer = ""; }
                } else if (action === 'clear') {
                    codeBuffer = "";
                    calcResEl.textContent = "0";
                } else if (action === 'backspace') {
                    codeBuffer = codeBuffer.slice(0, -1);
                    calcResEl.textContent = codeBuffer || "0";
                }
                return;
            }

            // REGULAR SCIENTIFIC CALCULATOR LOGIC
            if (action === 'digit') {
                if (justCalculated) {
                    tokens = [];
                    currentInput = val;
                    expression = "";
                    justCalculated = false;
                } else if (waitingForOperand) {
                    currentInput = val;
                    waitingForOperand = false;
                    expression = tokens.join(" ") + " " + currentInput;
                } else {
                    currentInput = currentInput === "0" ? val : currentInput + val;
                    expression = tokens.length > 0 ? (tokens.join(" ") + " " + currentInput) : "";
                }
                updateDisplay();
            }
        else if (action === 'op') {
            if (justCalculated) {
                tokens = [currentInput, val];
                waitingForOperand = true;
                justCalculated = false;
                expression = tokens.join(" ");
            } else if (waitingForOperand) {
                tokens[tokens.length - 1] = val;
                expression = tokens.join(" ");
            } else {
                tokens.push(currentInput);
                tokens.push(val);
                waitingForOperand = true;
                expression = tokens.join(" ");
            }
            updateDisplay();
        }
        else if (action === 'equals') {
            if (justCalculated) return;
            let evalList = tokens.slice();
            evalList.push(currentInput);
            const res = evaluateTokens(evalList);
            if (typeof res === 'string') {
                currentInput = res;
            } else {
                currentInput = String(Math.round(res * 1e10) / 1e10);
                lastCalculatedResult = currentInput;
            }
            expression = evalList.join(" ") + " =";
            tokens = [];
            waitingForOperand = false;
            justCalculated = true;
            updateDisplay();
        }
        else if (action === 'clear') {
            tokens = [];
            currentInput = "0";
            expression = "";
            waitingForOperand = false;
            justCalculated = false;
            updateDisplay();
        }
        else if (action === 'backspace') {
            if (justCalculated) return;
            currentInput = currentInput.length > 1 ? currentInput.slice(0, -1) : "0";
            updateDisplay();
        }
        else if (action === 'decimal') {
            if (justCalculated) {
                tokens = [];
                currentInput = "0.";
                expression = "";
                justCalculated = false;
            } else if (!currentInput.includes('.')) {
                currentInput += '.';
            }
            updateDisplay();
        }
        else if (action === 'percent') {
            const num = parseFloat(currentInput);
            if (!isNaN(num)) {
                currentInput = String(Math.round((num / 100) * 1e10) / 1e10);
                lastCalculatedResult = currentInput;
                updateDisplay();
            }
        }
        else if (action === 'fn') {
            const num = parseFloat(currentInput);
            if (isNaN(num)) return;
            let result = 0;
            if (val === 'sin') {
                result = Math.sin(num * (Math.PI / 180));
            } else if (val === 'cos') {
                result = Math.cos(num * (Math.PI / 180));
            } else if (val === 'tan') {
                result = Math.tan(num * (Math.PI / 180));
            } else if (val === 'log') {
                result = num > 0 ? Math.log10(num) : "Error";
            } else if (val === 'ln') {
                result = num > 0 ? Math.log(num) : "Error";
            } else if (val === 'sqr') {
                result = num * num;
            } else if (val === 'cube') {
                result = num * num * num;
            } else if (val === 'sqrt') {
                result = num >= 0 ? Math.sqrt(num) : "Error";
            }

            if (typeof result === 'number') {
                currentInput = String(Math.round(result * 1e10) / 1e10);
                lastCalculatedResult = currentInput;
            } else {
                currentInput = result;
            }
            expression = `${val}(${num}) =`;
            justCalculated = true;
            updateDisplay();
        }
        else if (action === 'const') {
            if (val === 'pi') currentInput = String(Math.round(Math.PI * 1e8) / 1e8);
            if (val === 'e') currentInput = String(Math.round(Math.E * 1e8) / 1e8);
            lastCalculatedResult = currentInput;
            updateDisplay();
        }
    });

        // CODE MODE SWITCH -> Redirect to main SolveCalc site
    if (codeToggle) {
        codeToggle.addEventListener('change', function() {
            if (this.checked) {
                this.checked = false;
                window.location.href = 'https://solvecalc.site/';
                return;
            }
            isCodeMode = false;
            codeBuffer = "";
            updateDisplay();
        });
    }

    // 5. GLOBAL KEYBOARD SHORTCUTS
    window.addEventListener('keydown', function(e) {
        
        if (document.activeElement && (document.activeElement.id === 'csNotebookText' || document.activeElement.id === 'csToolSearchInput' || document.activeElement.id === 'csChallengeInput')) return;

        if (e.key >= '0' && e.key <= '9') {
            const btn = document.querySelector(`.k-btn[data-action="digit"][data-val="${e.key}"]`);
            if (btn) btn.click();
        } else if (e.key === '.') {
            document.querySelector('.k-btn[data-action="decimal"]')?.click();
        } else if (e.key === '+' || e.key === '-') {
            const opVal = e.key === '-' ? '−' : '+';
            const btn = document.querySelector(`.k-btn[data-action="op"][data-val="${opVal}"]`);
            if (btn) btn.click();
        } else if (e.key === '*' || e.key === 'x') {
            document.querySelector('.k-btn[data-action="op"][data-val="×"]')?.click();
        } else if (e.key === '/') {
            e.preventDefault();
            document.querySelector('.k-btn[data-action="op"][data-val="÷"]')?.click();
        } else if (e.key === 'Enter' || e.key === '=') {
            e.preventDefault();
            document.querySelector('.k-btn[data-action="equals"]')?.click();
        } else if (e.key === 'Backspace') {
            document.querySelector('.k-btn[data-action="backspace"]')?.click();
        } else if (e.key === 'Escape') {
            document.querySelector('.k-btn[data-action="clear"]')?.click();
        } else if (e.key === '%') {
            document.querySelector('.k-btn[data-action="percent"]')?.click();
        }
    });

    // 6. HELPER TO LOAD EXAMPLES INTO CALCULATOR
    window.feedCalc = function(expr) {
        document.getElementById('scientific-calculator')?.scrollIntoView({ behavior: 'smooth' });
        try {
            let sanitized = expr.replace(/÷/g, '/').replace(/×/g, '*').replace(/−/g, '-');
            sanitized = sanitized.replace(/pi/g, Math.PI).replace(/e/g, Math.E);
            sanitized = sanitized.replace(/sin\((\d+)\)/g, (m, d) => Math.sin(d * Math.PI / 180));
            sanitized = sanitized.replace(/cos\((\d+)\)/g, (m, d) => Math.cos(d * Math.PI / 180));
            sanitized = sanitized.replace(/tan\((\d+)\)/g, (m, d) => Math.tan(d * Math.PI / 180));
            sanitized = sanitized.replace(/log\((\d+)\)/g, (m, d) => Math.log10(d));
            sanitized = sanitized.replace(/ln\((\d+)\)/g, (m, d) => Math.log(d));
            sanitized = sanitized.replace(/sqrt\((\d+)\)/g, (m, d) => Math.sqrt(d));
            sanitized = sanitized.replace(/\^/g, '**');

            const res = Function('"use strict"; return (' + sanitized + ')')();
            expression = expr + " =";
            currentInput = String(Math.round(res * 1e8) / 1e8);
            lastCalculatedResult = currentInput;
            justCalculated = true;
            updateDisplay();
        } catch (err) {
            expression = expr;
            currentInput = "Ready";
            updateDisplay();
        }
    };

    // 7. SMART RULED SCRATCHPAD FUNCTIONS
    const noteArea = document.getElementById('csNotebookText');
    const undoStack = [];
    const redoStack = [];

    if (noteArea) {
        noteArea.value = localStorage.getItem('cs_notebook_content') || '';
        undoStack.push(noteArea.value);

        noteArea.addEventListener('input', function() {
            localStorage.setItem('cs_notebook_content', this.value);
            undoStack.push(this.value);
            if (undoStack.length > 40) undoStack.shift();
        });

        // INSERT ANSWER
        document.getElementById('spInsertAns')?.addEventListener('click', function() {
            const start = noteArea.selectionStart;
            const end = noteArea.selectionEnd;
            const text = noteArea.value;
            const ans = lastCalculatedResult || currentInput || "0";
            noteArea.value = text.substring(0, start) + ans + text.substring(end);
            noteArea.selectionStart = noteArea.selectionEnd = start + ans.length;
            noteArea.focus();
            localStorage.setItem('cs_notebook_content', noteArea.value);
            undoStack.push(noteArea.value);
        });

        // UNDO
        document.getElementById('spUndo')?.addEventListener('click', function() {
            if (undoStack.length > 1) {
                redoStack.push(undoStack.pop());
                noteArea.value = undoStack[undoStack.length - 1];
                localStorage.setItem('cs_notebook_content', noteArea.value);
            }
        });

        // REDO
        document.getElementById('spRedo')?.addEventListener('click', function() {
            if (redoStack.length > 0) {
                const val = redoStack.pop();
                undoStack.push(val);
                noteArea.value = val;
                localStorage.setItem('cs_notebook_content', noteArea.value);
            }
        });

        // COPY
        document.getElementById('spCopy')?.addEventListener('click', function() {
            if (navigator.clipboard) {
                navigator.clipboard.writeText(noteArea.value).then(() => {
                    const orig = this.innerHTML;
                    this.innerHTML = "✓ Copied!";
                    setTimeout(() => { this.innerHTML = orig; }, 1800);
                });
            }
        });

        // DOWNLOAD .TXT
        document.getElementById('spDownload')?.addEventListener('click', function() {
            const blob = new Blob([noteArea.value], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'solvecalc-scratch-notes.txt';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });

        // PRINT / SAVE NOTES PDF
        document.getElementById('spPrint')?.addEventListener('click', function() {
            const printWin = window.open('', '_blank', 'width=850,height=900');
            if (!printWin) return;
            const now = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
            const noteText = noteArea.value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') || 'No notes entered.';
            printWin.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>SolveCalc Scratch Notes and Homework Proof</title>
    <style>
        @page { size: A4 portrait; margin: 12mm 15mm; }
        * { box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; padding: 24px; color: #0F172A; line-height: 1.5; margin: 0; background: #FFF; }
        .cs-hdr { border-bottom: 2px solid #0F172A; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-end; }
        .cs-brand { font-size: 18pt; font-weight: 800; color: #0F172A; }
        .cs-brand span { color: #0284C7; }
        .cs-tag { font-size: 8.5pt; color: #64748B; text-transform: uppercase; font-weight: 600; letter-spacing: 0.8px; }
        .cs-meta { text-align: right; font-size: 8.5pt; color: #475569; }
        .cs-st-bar { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 6px; padding: 10px 14px; margin-bottom: 18px; font-size: 9pt; }
        .cs-line { border-bottom: 1px solid #94A3B8; display: inline-block; min-width: 170px; }
        .cs-notes-box { background: #FAFAFA; border: 1px solid #E2E8F0; border-radius: 6px; padding: 16px; font-family: 'Fira Code', ui-monospace, Menlo, monospace; font-size: 9.5pt; white-space: pre-wrap; line-height: 1.7; min-height: 380px; color: #1E293B; }
        .cs-ftr { margin-top: 20px; border-top: 1px solid #E2E8F0; padding-top: 8px; font-size: 7.5pt; color: #94A3B8; display: flex; justify-content: space-between; }
        .cs-tip { background: #0F172A; color: #FFF; padding: 10px 16px; border-radius: 6px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; font-size: 8.5pt; }
        .cs-btn { background: #0284C7; color: #FFF; border: none; border-radius: 4px; padding: 6px 14px; font-weight: 600; cursor: pointer; }
        @media print { .cs-tip { display: none !important; } body { padding: 0 !important; } }
    </style>
</head>
<body>
    <div class="cs-tip">
        <span>💡 <strong>Tip:</strong> In the print prompt, choose <strong>Destination &gt; Save as PDF</strong> to download your working notes sheet.</span>
        <button type="button" class="cs-btn" onclick="window.print()">Print / Save PDF</button>
    </div>
    <div class="cs-hdr">
        <div><div class="cs-brand">Solve<span>Calc</span></div><div class="cs-tag">Student Math Working &amp; Scratchpad Sheet</div></div>
        <div class="cs-meta"><div><strong>Portal:</strong> solvecalc.site</div><div><strong>Date:</strong> ${now}</div></div>
    </div>
    <div class="cs-st-bar">
        <div>Student Name: <span class="cs-line"></span></div>
        <div>Course / Section: <span class="cs-line"></span></div>
    </div>
    <div class="cs-notes-box">${noteText}</div>
    <div class="cs-ftr">
        <div>Created with SolveCalc Scratchpad (https://solvecalc.site) — 100% Free Offline-Ready Math Suite</div>
        <div>Page 1 of 1</div>
    </div>
    <script>window.onload=function(){setTimeout(function(){window.print();},350);};</` + `script>
</body>
</html>`);
            printWin.document.close();
        });

        // CLEAR
        document.getElementById('spClear')?.addEventListener('click', function() {
            if (confirm("Clear all scratch notes?")) {
                noteArea.value = '';
                localStorage.removeItem('cs_notebook_content');
                undoStack.length = 0;
                redoStack.length = 0;
            }
        });
    }

});