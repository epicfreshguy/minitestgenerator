// JavaScript Code for CodePen
document.addEventListener('DOMContentLoaded', () => {

  const introScreen = document.getElementById('intro-screen');
  const questionsView = document.getElementById('questions-view');
  const resultsView = document.getElementById('results-view');
  const pasteBtn = document.getElementById('paste-script-btn');
  const copyPromptBtn = document.getElementById('copy-prompt-btn');
  const loadBtn = document.getElementById('load-btn');
  const pasteInput = document.getElementById('paste-input');
  const questionsList = document.getElementById('questions-list');
  const passageContainer = document.getElementById('passage-container');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const timerControls = document.getElementById('timer-controls');
  const timerMinutesInput = document.getElementById('timer-minutes');
  const toggleTimerBtn = document.getElementById('toggle-timer-btn');
  const timerDisplay = document.getElementById('timer-display');
  const restartBtn = document.getElementById('restart-btn');
  const progressCounter = document.getElementById('progress-counter');

  const QUESTIONS_PER_PAGE = 5;

  let allQuestions = [];
  let currentPage = 0;
  let userAnswers = {};
  let timerInterval;
  let timerEndTime;
  let timerActive = false;

  const loadQuestions = (questions) => {
    allQuestions = questions;
    currentPage = 0;
    userAnswers = {};
    showScreen('questions-view');
    renderPage();
    if (timerActive) {
      startTimer();
    }
  };

  const showScreen = (screenId) => {
    introScreen.classList.add('hidden');
    questionsView.classList.add('hidden');
    resultsView.classList.add('hidden');
    document.getElementById(screenId).classList.remove('hidden');
  };

  const startTimer = () => {
    if (timerInterval) clearInterval(timerInterval);
    const totalMilliseconds = parseInt(timerMinutesInput.value, 10) * 60 * 1000;
    timerEndTime = Date.now() + totalMilliseconds;
    timerDisplay.classList.remove('hidden');
    
    timerInterval = setInterval(() => {
      const remainingTime = timerEndTime - Date.now();
      if (remainingTime <= 0) {
        clearInterval(timerInterval);
        timerDisplay.textContent = "Time's Up!";
        showResults();
        return;
      }
      const minutes = Math.floor(remainingTime / 60000);
      const seconds = Math.floor((remainingTime % 60000) / 1000);
      timerDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }, 1000);
  };

  const stopTimer = () => {
    if (timerInterval) clearInterval(timerInterval);
    timerDisplay.classList.add('hidden');
    timerMinutesInput.classList.remove('hidden');
    document.querySelector('label[for="timer-minutes"]').classList.remove('hidden');
    toggleTimerBtn.textContent = 'Turn On Timer';
    timerActive = false;
  };

  const toggleTimer = () => {
    timerActive = !timerActive;
    toggleTimerBtn.textContent = timerActive ? 'Turn Off Timer' : 'Turn On Timer';
    timerMinutesInput.classList.toggle('hidden', timerActive);
    document.querySelector('label[for="timer-minutes"]').classList.toggle('hidden', timerActive);
  };

  const renderPage = () => {
    questionsList.innerHTML = '';
    passageContainer.innerHTML = '';

    const start = currentPage * QUESTIONS_PER_PAGE;
    const end = start + QUESTIONS_PER_PAGE;
    const allQuestionItems = allQuestions.filter(q => q.type !== 'passage');
    const questionsForPage = allQuestionItems.slice(start, end);
    const totalQuestions = allQuestionItems.length;

    progressCounter.textContent = `Question ${Math.min(end, totalQuestions)} of ${totalQuestions}`;

    const questionsWithPassage = questionsForPage.filter(q => q.passageId);

    if (questionsWithPassage.length > 0) {
      const passageId = questionsWithPassage[0].passageId;
      const passage = allQuestions.find(q => q.id === passageId);
      if (passage) {
        passageContainer.innerHTML = `<h3>${passage.title}</h3><p>${passage.text}</p>`;
        passageContainer.classList.remove('hidden');
      } else {
        passageContainer.classList.add('hidden');
      }
    } else {
      passageContainer.classList.add('hidden');
    }

    questionsForPage.forEach(q => {
      const questionHtml = createQuestionElement(q);
      questionsList.appendChild(questionHtml);
    });

    updatePaginationButtons();
  };

  const createQuestionElement = (question) => {
    const group = document.createElement('div');
    group.className = 'question-group';
    group.dataset.id = question.id;

    let html = `<div class="question-text">${question.question}</div>`;

    if (question.type === 'multiple-choice' || question.type === 'select-all') {
      const type = question.type === 'multiple-choice' ? 'radio' : 'checkbox';
      const name = `q-${question.id}`;
      html += `<ul class="options-list">`;
      question.options.forEach(option => {
        const isChecked = userAnswers[question.id] && (Array.isArray(userAnswers[question.id]) ? userAnswers[question.id].includes(option) : userAnswers[question.id] === option);
        html += `
          <li class="option-item">
            <label>
              <input type="${type}" name="${name}" value="${option}" ${isChecked ? 'checked' : ''}>
              ${option}
            </label>
          </li>`;
      });
      html += `</ul>`;
    } else if (question.type === 'fill-in-the-blank') {
      const savedAnswer = userAnswers[question.id] || '';
      html += `<div class="fill-in-the-blank"><input type="text" data-id="${question.id}" value="${savedAnswer}"></div>`;
    } else if (question.type === 'drag-and-drop') {
      const userOrder = userAnswers[question.id] || [...question.options.map(o => o.value)];
      html += `<div class="drag-and-drop-container" data-id="${question.id}">`;
      userOrder.forEach(value => {
        const option = question.options.find(o => o.value === value);
        if (option) {
          html += `<div class="drag-item" draggable="true" data-value="${option.value}">${option.text}</div>`;
        }
      });
      html += `</div>`;
    }

    group.innerHTML = html;
    return group;
  };

  const updatePaginationButtons = () => {
    const totalQuestions = allQuestions.filter(q => q.type !== 'passage').length;
    const totalPages = Math.ceil(totalQuestions / QUESTIONS_PER_PAGE);
    const isLastPage = currentPage >= totalPages - 1;

    prevBtn.classList.toggle('hidden', currentPage === 0);
    
    if (isLastPage) {
      nextBtn.textContent = 'Submit Test';
      nextBtn.removeEventListener('click', handleNextPage);
      nextBtn.addEventListener('click', handleSubmitTest);
    } else {
      nextBtn.textContent = 'Next';
      nextBtn.removeEventListener('click', handleSubmitTest);
      nextBtn.addEventListener('click', handleNextPage);
    }
  };

  const recordAnswers = () => {
    const pageQuestions = allQuestions.filter(q => q.type !== 'passage').slice(currentPage * QUESTIONS_PER_PAGE, (currentPage * QUESTIONS_PER_PAGE) + QUESTIONS_PER_PAGE);

    pageQuestions.forEach(q => {
      const questionElement = document.querySelector(`.question-group[data-id="${q.id}"]`);
      if (!questionElement) return;

      if (q.type === 'multiple-choice') {
        const selectedOption = questionElement.querySelector('input:checked');
        if (selectedOption) {
          userAnswers[q.id] = selectedOption.value;
        } else {
          delete userAnswers[q.id];
        }
      } else if (q.type === 'select-all') {
        const selectedOptions = Array.from(questionElement.querySelectorAll('input:checked')).map(input => input.value);
        userAnswers[q.id] = selectedOptions;
      } else if (q.type === 'fill-in-the-blank') {
        const input = questionElement.querySelector('input');
        if (input) {
          userAnswers[q.id] = input.value;
        }
      } else if (q.type === 'drag-and-drop') {
        const items = questionElement.querySelectorAll('.drag-item');
        userAnswers[q.id] = Array.from(items).map(item => item.dataset.value);
      }
    });
  };

  const showResults = () => {
    stopTimer();
    showScreen('results-view');
    let correctCount = 0;
    const allQuestionItems = allQuestions.filter(q => q.type !== 'passage');
    const totalQuestions = allQuestionItems.length;
    const resultsDetails = document.getElementById('results-details');
    resultsDetails.innerHTML = '';

    const categoryAnalytics = {};

    allQuestionItems.forEach(q => {
      let isCorrect = false;
      const userAnswer = userAnswers[q.id];

      // Initialize category counters
      if (!categoryAnalytics[q.type]) {
        categoryAnalytics[q.type] = { correct: 0, total: 0 };
      }
      categoryAnalytics[q.type].total++;

      if (q.type === 'multiple-choice') {
        isCorrect = userAnswer === q.answer;
      } else if (q.type === 'select-all') {
        const sortedUser = Array.isArray(userAnswer) ? [...userAnswer].sort() : [];
        const sortedAnswer = [...q.answer].sort();
        isCorrect = JSON.stringify(sortedUser) === JSON.stringify(sortedAnswer);
      } else if (q.type === 'fill-in-the-blank') {
        isCorrect = (userAnswer || '').toLowerCase().trim() === q.answer.toLowerCase().trim();
      } else if (q.type === 'drag-and-drop') {
        isCorrect = JSON.stringify(userAnswer) === JSON.stringify(q.answer);
      }
      
      if (isCorrect) {
        correctCount++;
        categoryAnalytics[q.type].correct++;
      }

      const resultHTML = `
        <div class="question-result">
          <div class="question-text">${q.question}</div>
          <div class="result-status" style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}">
            ${isCorrect ? 'Correct' : 'Incorrect'}
          </div>
          <div class="explanation">
            <strong>Your Answer:</strong> ${Array.isArray(userAnswer) ? userAnswer.join(', ') : userAnswer || 'No Answer'}<br>
            <strong>Correct Answer:</strong> ${Array.isArray(q.answer) ? q.answer.join(', ') : q.answer}<br>
            ${q.explanation ? `<p><strong>Explanation:</strong> ${q.explanation}</p>` : ''}
          </div>
        </div>
      `;
      resultsDetails.insertAdjacentHTML('beforeend', resultHTML);
    });

    const score = (correctCount / totalQuestions) * 100;
    const summarySection = document.getElementById('summary-section');
    
    let analyticsHtml = '';
    for (const type in categoryAnalytics) {
        const data = categoryAnalytics[type];
        const percentage = totalQuestions > 0 ? (data.correct / data.total * 100).toFixed(1) : 0;
        const displayName = type.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        analyticsHtml += `<div class="analytics-item"><strong>${displayName}:</strong> ${data.correct} of ${data.total} correct (${percentage}%)</div>`;
    }

    summarySection.innerHTML = `
      <p>You answered <strong>${correctCount} out of ${totalQuestions}</strong> questions correctly.</p>
      <p>Your overall score: <strong>${score.toFixed(1)}%</strong></p>
      <div class="analytics-breakdown">
        <h4>Breakdown by Question Type</h4>
        ${analyticsHtml}
      </div>
    `;
  };

  // Event Handlers
  const handleNextPage = () => {
    recordAnswers();
    currentPage++;
    renderPage();
  };

  const handleSubmitTest = () => {
    recordAnswers();
    showResults();
  };


  // Event Listeners
  loadBtn.addEventListener('click', () => {
    try {
      const script = pasteInput.value;
      const newQuestions = JSON.parse(script.match(/\[.*\]/s)[0]);
      if (Array.isArray(newQuestions)) {
        loadQuestions(newQuestions);
      } else {
        alert('Invalid question script. Please paste a valid JSON array.');
      }
    } catch (e) {
      alert('Error parsing question script. Please check the format.');
      console.error(e);
    }
  });

  restartBtn.addEventListener('click', () => {
    showScreen('intro-screen');
    stopTimer();
  });
  
  toggleTimerBtn.addEventListener('click', toggleTimer);

  copyPromptBtn.addEventListener('click', () => {
    const promptText = "Make me a set of RLA questions based on this prompt:\n\n" + document.querySelector('.prompt-box p').innerText;
    navigator.clipboard.writeText(promptText)
      .then(() => {
        const originalText = copyPromptBtn.textContent;
        copyPromptBtn.textContent = 'Copied!';
        setTimeout(() => {
          copyPromptBtn.textContent = originalText;
        }, 2000);
      })
      .catch(err => {
        console.error('Failed to copy text: ', err);
      });
  });

  pasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      pasteInput.value = text;
      const originalText = pasteBtn.textContent;
        pasteBtn.textContent = 'Pasted!';
        setTimeout(() => {
          pasteBtn.textContent = originalText;
        }, 2000);
    } catch (err) {
      console.error('Failed to read clipboard contents: ', err);
    }
  });
  
  // Initial event listeners for navigation
  nextBtn.addEventListener('click', handleNextPage);
  prevBtn.addEventListener('click', () => {
    recordAnswers();
    currentPage--;
    renderPage();
  });

  questionsList.addEventListener('change', (e) => {
    const input = e.target;
    const questionGroup = input.closest('.question-group');
    if (!questionGroup) return;

    const questionId = questionGroup.dataset.id;
    const question = allQuestions.find(q => q.id === questionId);
    if (!question) return;

    if (question.type === 'multiple-choice') {
      userAnswers[questionId] = input.value;
    } else if (question.type === 'select-all') {
      userAnswers[questionId] = userAnswers[questionId] || [];
      if (input.checked) {
        if (!userAnswers[questionId].includes(input.value)) {
          userAnswers[questionId].push(input.value);
        }
      } else {
        const index = userAnswers[questionId].indexOf(input.value);
        if (index > -1) {
          userAnswers[questionId].splice(index, 1);
        }
      }
    }
  });

  questionsList.addEventListener('input', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') {
      const questionId = e.target.dataset.id;
      userAnswers[questionId] = e.target.value;
    }
  });

  let draggedItem = null;

  questionsList.addEventListener('dragstart', (e) => {
    if (e.target.classList.contains('drag-item')) {
      draggedItem = e.target;
      setTimeout(() => draggedItem.style.opacity = '0.5', 0);
    }
  });

  questionsList.addEventListener('dragend', (e) => {
    setTimeout(() => draggedItem.style.opacity = '1', 0);
    draggedItem = null;
  });

  questionsList.addEventListener('dragover', (e) => {
    e.preventDefault();
    const container = e.target.closest('.drag-and-drop-container');
    if (!container) return;
    const afterElement = getDragAfterElement(container, e.clientY);
    const draggable = document.querySelector('.drag-item[draggable="true"]');
    if (afterElement == null) {
      container.appendChild(draggable);
    } else {
      container.insertBefore(draggable, afterElement);
    }
  });

  function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.drag-item:not(.dragging)')];
    return draggableElements.reduce((closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closest.offset) {
        return { offset: offset, element: child };
      } else {
        return closest;
      }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
  }
});