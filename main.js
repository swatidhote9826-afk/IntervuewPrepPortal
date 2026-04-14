/* PrepPortal - Core Interaction Engine */


document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    renderQAList(); // New component
    initChat();
    initMCQ();
    setupNavigation();
});

// --- Dynamic Q&A Rendering ---
function renderQAList() {
    const qaList = document.getElementById('qa-list');
    if (!qaList) return;

    const category = document.body.dataset.category || 'html';
    const questions = INTERVIEW_DATA[category];

    if (!questions) {
        qaList.innerHTML = '<p>No questions found for this category.</p>';
        return;
    }

    qaList.innerHTML = questions.map((q, index) => `
        <div class="glass qa-card accordion">
            <div class="question" onclick="toggleAccordion(this)">
                <span class="question-num">${index + 1}</span>
                <span>${q.q}</span>
                <span class="chevron">▼</span>
            </div>
            <div class="answer" style="display: none;">
                ${q.a}
            </div>
        </div>
    `).join('');
}

window.toggleAccordion = function(element) {
    const parent = element.parentElement;
    const answer = parent.querySelector('.answer');
    const chevron = element.querySelector('.chevron');
    
    const isVisible = answer.style.display === 'block';
    
    // Close all others (optional, but cleaner)
    document.querySelectorAll('.qa-card .answer').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.qa-card .chevron').forEach(el => el.style.transform = 'rotate(0deg)');

    if (!isVisible) {
        answer.style.display = 'block';
        chevron.style.transform = 'rotate(180deg)';
    } else {
        answer.style.display = 'none';
        chevron.style.transform = 'rotate(0deg)';
    }
}

// --- Theme Management ---
function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const currentTheme = localStorage.getItem('theme') || 'dark';

    if (currentTheme === 'light') {
        document.body.classList.add('light-theme');
        if (themeToggle) themeToggle.innerText = '🌙';
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('light-theme');
            const theme = document.body.classList.contains('light-theme') ? 'light' : 'dark';
            localStorage.setItem('theme', theme);
            themeToggle.innerText = theme === 'light' ? '🌙' : '☀️';
        });
    }
}

// --- Chat Agent Logic ---
let currentChatCategory = 'html'; // default
let currentChatQuestionIndex = 0;

function initChat() {
    const chatInput = document.getElementById('chat-input');
    const chatSend = document.getElementById('chat-send');
    const chatMessages = document.getElementById('chat-messages');

    if (!chatInput || !chatSend) return;

    // Detect category from URL or data attribute
    const category = document.body.dataset.category || 'html';
    currentChatCategory = category;

    // Reset Chat
    chatMessages.innerHTML = '';
    askQuestion();

    chatSend.addEventListener('click', handleUserMessage);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleUserMessage();
    });

    function askQuestion() {
        const questions = INTERVIEW_DATA[currentChatCategory];
        if (currentChatQuestionIndex >= questions.length) {
            addMessage("🎉 You've completed the practice session for this category! Feel free to refresh to start over.", 'bot');
            return;
        }

        const q = questions[currentChatQuestionIndex].q;
        addMessage(`Agent: Here is your next question:\n\n**${q}**`, 'bot');
    }

    function handleUserMessage() {
        const text = chatInput.value.trim();
        if (!text) return;

        addMessage(text, 'user');
        chatInput.value = '';

        // "Agent" Validation Logic (Simple keyword matching or just providing the answer)
        setTimeout(() => {
            const correctAnswer = INTERVIEW_DATA[currentChatCategory][currentChatQuestionIndex].a;
            addMessage(`Agent: Good attempt! The complete answer is:\n\n_${correctAnswer}_`, 'bot');
            
            currentChatQuestionIndex++;
            setTimeout(askQuestion, 1500);
        }, 1000);
    }

    function addMessage(text, sender) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}`;
        msgDiv.innerHTML = text.replace(/\n/g, '<br>');
        chatMessages.appendChild(msgDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

// --- MCQ Logic ---
function initMCQ() {
    const mcqArea = document.getElementById('mcq-area');
    if (!mcqArea) return;

    const category = document.body.dataset.category || 'html';
    const questions = MCQ_DATA[category];

    if (!questions) {
        mcqArea.innerHTML = '<p>No MCQ questions found for this category.</p>';
        return;
    }

    let currentIdx = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let mistakes = []; // Store { q, correct, user }

    const escapeHTML = str => str.replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);

    renderMCQ();

    function renderMCQ() {
        if (currentIdx >= questions.length) {
            showResults();
            return;
        }

        const qData = questions[currentIdx];
        
        let html = `
            <div class="question">
                <span class="question-num">${currentIdx + 1}</span> 
                ${escapeHTML(qData.q)}
            </div>
            <div class="mcq-options-list">
        `;
        
        qData.options.forEach((opt, i) => {
            html += `<button class="mcq-option" data-index="${i}">${escapeHTML(opt)}</button>`;
        });

        html += `
            </div>
            <div class="mcq-footer">
                <button id="next-mcq" class="btn-primary next-btn" disabled>Next Question</button>
            </div>
        `;

        mcqArea.innerHTML = html;

        // Listeners for options
        const optionBtns = mcqArea.querySelectorAll('.mcq-option');
        const nextBtn = document.getElementById('next-mcq');
        let answered = false;

        optionBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (answered) return;
                answered = true;
                
                const selected = parseInt(btn.dataset.index);
                const isCorrect = selected === qData.correct;

                if (isCorrect) {
                    btn.classList.add('correct');
                    correctCount++;
                } else {
                    btn.classList.add('wrong');
                    optionBtns[qData.correct].classList.add('correct');
                    wrongCount++;
                    mistakes.push({
                        question: qData.q,
                        correct: qData.options[qData.correct],
                        user: qData.options[selected]
                    });
                }

                nextBtn.disabled = false;
            });
        });

        // Next button listener
        nextBtn.addEventListener('click', () => {
            currentIdx++;
            renderMCQ();
        });
    }

    function showResults() {
        let html = `
            <div class="quiz-results">
                <h3>Quiz Results 🌟</h3>
                <div class="score-board">
                    <div class="score-item right">
                        <span class="score-val">${correctCount}</span>
                        <span class="score-label">Right</span>
                    </div>
                    <div class="score-item wrong">
                        <span class="score-val">${wrongCount}</span>
                        <span class="score-label">Wrong</span>
                    </div>
                </div>
                <div class="result-actions">
                    <button class="btn-primary" onclick="location.reload()">Restart Quiz</button>
                    ${mistakes.length > 0 ? `<button id="view-mistakes" class="btn-primary review-btn">Review Mistakes</button>` : ''}
                </div>
                <div id="mistake-container" class="mistake-list" style="display:none;"></div>
            </div>
        `;
        mcqArea.innerHTML = html;

        const viewMistakesBtn = document.getElementById('view-mistakes');
        if (viewMistakesBtn) {
            viewMistakesBtn.addEventListener('click', () => {
                const container = document.getElementById('mistake-container');
                container.style.display = 'block';
                viewMistakesBtn.style.display = 'none';

                let mHtml = '<h4>Review Your Mistakes:</h4>';
                mistakes.forEach(m => {
                    mHtml += `
                        <div class="mistake-item">
                            <div class="mistake-q">${escapeHTML(m.question)}</div>
                            <div class="mistake-ans">
                                <span class="ans-correct">✅ Correct: ${escapeHTML(m.correct)}</span>
                                <span class="ans-user">❌ Yours: ${escapeHTML(m.user)}</span>
                            </div>
                        </div>
                    `;
                });
                container.innerHTML = mHtml;
            });
        }
    }
}

// --- Navigation Helpers ---
function setupNavigation() {
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('.nav-links a');
    
    navLinks.forEach(link => {
        if (link.getAttribute('href') === currentPath.split('/').pop()) {
            link.classList.add('active');
        }
    });
}
