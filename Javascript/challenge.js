/* Note: AI tools helped our team debug the quiz steps and score display,
 * and we checked the answer and restart flow ourselves. Answers and scores only
 * live in this page while the activity is open. We use the browser's built-in
 * scrollIntoView method to bring the result into view:
 * https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollIntoView
 */
(() => {
    "use strict";

    window.HumainMotion?.reveal([
        ".challenge-main > .page-hero",
        ".progress-wrap",
        ".question-card",
        "#question-actions",
        "#results"
    ]);

    const questionCards = [...document.querySelectorAll(".question-card")];
    const progressLabel = document.getElementById("progress-label");
    const progressPercent = document.getElementById("progress-percent");
    const progressFill = document.getElementById("progress-fill");
    const submitButton = document.getElementById("submit-answer");
    const actions = document.getElementById("question-actions");
    const results = document.getElementById("results");
    const restartButton = document.getElementById("restart");
    const finalScore = document.getElementById("final-score");
    const resultMessage = document.getElementById("result-message");

    if (
        questionCards.length === 0 ||
        !progressLabel ||
        !progressPercent ||
        !progressFill ||
        !submitButton ||
        !actions ||
        !results ||
        !restartButton ||
        !finalScore ||
        !resultMessage
    ) return;

    let currentQuestion = 0;
    let score = 0;
    let selectedChoice = null;
    let hasSubmitted = false;

    // Starting a question clears its old feedback and selection before we refresh the progress display.
    function showQuestion(index) {
        currentQuestion = index;
        selectedChoice = null;
        hasSubmitted = false;

        questionCards.forEach((card, cardIndex) => {
            card.hidden = cardIndex !== index;
            card.querySelectorAll(".choice").forEach((choice) => {
                choice.disabled = false;
                choice.classList.remove("selected");
            });
            card.querySelector(".question-feedback")?.classList.remove("visible");
        });

        submitButton.disabled = true;
        submitButton.textContent = "Submit Answer ↗";
        progressLabel.textContent = "Question " + (index + 1) + " of " + questionCards.length;
        const completedPercent = Math.round((index / questionCards.length) * 100);
        progressPercent.textContent = completedPercent + "% completed";
        progressFill.style.width = completedPercent + "%";
        results.classList.remove("visible");
        actions.style.display = "flex";
    }

    function showResults() {
        actions.style.display = "none";
        progressPercent.textContent = "100% completed";
        progressFill.style.width = "100%";
        finalScore.textContent = String(score);
        if (score === questionCards.length) {
            resultMessage.textContent = "Amazing! You spotted every human-created image.";
        } else if (score >= Math.ceil(questionCards.length * 0.6)) {
            resultMessage.textContent = "Nice work! You have a good eye, but AI can still surprise you.";
        } else {
            resultMessage.textContent = "It is harder than it looks. Human and AI creativity can be difficult to tell apart.";
        }
        results.classList.add("visible");
        results.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "center"
        });
    }

    // First click records and reveals the answer; the next advances or shows the final score.
    function submitAnswer() {
        if (hasSubmitted) {
            if (currentQuestion < questionCards.length - 1) {
                showQuestion(currentQuestion + 1);
            } else {
                showResults();
            }
            return;
        }

        if (!selectedChoice) return;

        hasSubmitted = true;
        const card = questionCards[currentQuestion];
        const correctAnswer = card.dataset.answer;
        // The score changes once per submitted answer, after a visitor has picked a choice.
        if (selectedChoice === correctAnswer) score += 1;

        const feedback = card.querySelector(".question-feedback");
        if (feedback) {
            feedback.textContent = selectedChoice === correctAnswer
                ? `Correct! You chose Image ${correctAnswer}.`
                : `You chose Image ${selectedChoice}. Correct answer: Image ${correctAnswer}.`;
            feedback.classList.add("visible");
        }
        card.querySelectorAll(".choice").forEach((choice) => {
            choice.disabled = true;
            choice.classList.toggle("selected", choice.dataset.choice === correctAnswer);
        });

        submitButton.disabled = false;
        submitButton.textContent = currentQuestion === questionCards.length - 1
            ? "View Results"
            : "Next Question →";
    }

    questionCards.forEach((card) => {
        card.querySelectorAll(".choice").forEach((choice) => {
            choice.addEventListener("click", () => {
                if (hasSubmitted) return;
                card.querySelectorAll(".choice").forEach((item) => item.classList.remove("selected"));
                choice.classList.add("selected");
                selectedChoice = choice.dataset.choice;
                submitButton.disabled = false;
            });
        });
    });

    submitButton.addEventListener("click", submitAnswer);
    restartButton.addEventListener("click", () => {
        score = 0;
        showQuestion(0);
        window.scrollTo({
            top: 0,
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
        });
    });

    showQuestion(0);
})();
