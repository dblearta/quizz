const questionElement = document.getElementById('question');
const choices = Array.from(document.getElementsByClassName('choice-text'));
const timerElement = document.getElementById('timer'); 
const scoreElement = document.getElementById('score');
const timerBar = document.getElementById('timer-bar');

let questions = [], currentQuestion = {}, acceptingAnswers = false;
let score = 0, correctAnswers = 0, questionCounter = 0;
let timerInterval = null, timeLeft = 15;
const TIME_LIMIT = 15;

const amount = localStorage.getItem('quizAmount') || '5';
const category = localStorage.getItem('quizCategory') || 'any';
const difficulty = localStorage.getItem('quizDifficulty') || 'any';
let apiUrl = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
if (category !== 'any') apiUrl += `&category=${category}`;
if (difficulty !== 'any') apiUrl += `&difficulty=${difficulty}`;

const decodeHTML = html => {
    const txt = document.createElement('textarea');
    txt.innerHTML = html;
    return txt.value;
};

fetch(apiUrl)
    .then(res => res.json())
    .then(data => {
        if (!data.results?.length) throw new Error("No questions found.");
        
        questions = data.results.map(q => {
            const formatted = { question: decodeHTML(q.question) };
            const incorrect = q.incorrect_answers.map(ans => decodeHTML(ans));
            
            formatted.answer = Math.floor(Math.random() * 4) + 1;
            incorrect.splice(formatted.answer - 1, 0, decodeHTML(q.correct_answer));
            incorrect.forEach((choice, idx) => formatted['choice' + (idx + 1)] = choice);
            
            return formatted;
        });

        startQuiz();
    })
    .catch(err => {
        console.error(err);
        questionElement.innerText = "Failed to load questions. Try changing your options!";
    });

function startQuiz() {
    questionCounter = 0;
    score = 0;
    correctAnswers = 0;
    updateScoreDisplay();
    getNewQuestion();
}

function startTimer() {
    clearInterval(timerInterval);
    timeLeft = TIME_LIMIT;
    
    if (timerBar) {
        timerBar.style.transition = 'none';
        timerBar.style.width = '100%';
        setTimeout(() => timerBar.style.transition = 'width 1s linear', 50);
    }
    if (timerElement) timerElement.innerText = `Time Left: ${timeLeft}s`;

    timerInterval = setInterval(() => {
        timeLeft--;
        if (timerElement) timerElement.innerText = `Time Left: ${timeLeft}s`;
        if (timerBar) timerBar.style.width = `${(timeLeft / TIME_LIMIT) * 100}%`;

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            handleTimeout();
        }
    }, 1000);
}

function handleTimeout() {
    acceptingAnswers = false;
    const correctEl = choices.find(c => c.dataset['number'] == currentQuestion.answer)?.parentElement;
    if (correctEl) correctEl.classList.add('correct');

    setTimeout(() => {
        if (correctEl) correctEl.classList.remove('correct');
        getNewQuestion();
    }, 1200);
}

function updateScoreDisplay() {
    if (scoreElement) scoreElement.innerText = `Score: ${score}`;
}

function getNewQuestion() {
    if (!questions.length || questionCounter >= questions.length) {
        clearInterval(timerInterval);
        endQuiz();
        return;
    }

    currentQuestion = questions[questionCounter++];
    questionElement.innerText = currentQuestion.question;

    choices.forEach(choice => {
        choice.innerText = currentQuestion['choice' + choice.dataset['number']];
    });

    acceptingAnswers = true;
    startTimer();
}

function endQuiz() {
    localStorage.setItem('mostRecentScore', score);

    const highScores = JSON.parse(localStorage.getItem('highScores')) || [];
    highScores.push({ score, totalQuestions: questions.length, date: new Date().toLocaleDateString() });
    highScores.sort((a, b) => b.score - a.score);
    highScores.splice(5);
    
    localStorage.setItem('highScores', JSON.stringify(highScores));

    alert(`Game Over! Final Score: ${score} Points (${correctAnswers}/${questions.length} Correct)`);
    window.location.assign('index.html');
}


choices.forEach(choice => {
    choice.parentElement.addEventListener('click', () => {
        if (!acceptingAnswers) return;
        acceptingAnswers = false;
        clearInterval(timerInterval);

        const isCorrect = choice.dataset['number'] == currentQuestion.answer;
        const correctEl = choices.find(c => c.dataset['number'] == currentQuestion.answer)?.parentElement;

        if (isCorrect) {
            score += 10;
            correctAnswers++;
            updateScoreDisplay();
            choice.parentElement.classList.add('correct');
        } else {
            choice.parentElement.classList.add('incorrect');
            if (correctEl) correctEl.classList.add('correct');
        }

        setTimeout(() => {
            choice.parentElement.classList.remove('correct', 'incorrect');
            if (correctEl) correctEl.classList.remove('correct');
            getNewQuestion();
        }, 1200);
    });
});