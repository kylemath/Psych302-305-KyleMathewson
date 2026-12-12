(() => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const images = Object.fromEntries(
    alphabet.map(letter => [letter, `assets/fingerspelling/${letter}.webp`])
  );
  const elements = {
    length: document.getElementById("fingerLength"),
    speed: document.getElementById("fingerSpeed"),
    speedLabel: document.getElementById("fingerSpeedLabel"),
    mode: document.getElementById("fingerMode"),
    display: document.getElementById("fingerDisplay"),
    hint: document.getElementById("fingerHint"),
    newButton: document.getElementById("fingerNew"),
    replayButton: document.getElementById("fingerReplay"),
    revealButton: document.getElementById("fingerReveal"),
    form: document.getElementById("fingerForm"),
    guess: document.getElementById("fingerGuess"),
    checkButton: document.getElementById("fingerCheckAnswer"),
    feedback: document.getElementById("fingerFeedback"),
    score: document.getElementById("fingerScore"),
    alphabet: document.getElementById("fingerAlphabet")
  };

  let wordBank;
  let target = "";
  let timer = null;
  let playing = false;
  let correct = 0;
  let total = 0;
  let lastWord = "";
  let answered = false;

  function show(letter) {
    elements.display.replaceChildren();
    elements.display.className = "finger-letter";
    elements.display.dataset.letter = letter;

    if (!images[letter]) {
      elements.display.textContent = letter;
      return;
    }

    const image = new Image();
    image.src = images[letter];
    image.alt = `ASL handshape for ${letter}`;
    image.onerror = () => {
      if (elements.display.dataset.letter === letter) {
        elements.display.textContent = letter;
        elements.hint.textContent = `The image for ${letter} could not be loaded.`;
      }
    };
    elements.display.append(image);
  }

  function renderGallery() {
    elements.alphabet.replaceChildren();
    alphabet.forEach(letter => {
      const tile = document.createElement("button");
      tile.className = "finger-tile";
      tile.type = "button";
      tile.setAttribute("aria-label", `Preview ASL letter ${letter}`);

      const image = document.createElement("img");
      image.src = images[letter];
      image.alt = "";
      image.onerror = () => {
        const fallback = document.createElement("span");
        fallback.textContent = letter;
        image.replaceWith(fallback);
      };

      const label = document.createElement("strong");
      label.textContent = letter;
      tile.append(image, label);
      tile.addEventListener("click", () => {
        stopPlayback();
        elements.replayButton.disabled = false;
        show(letter);
        elements.hint.textContent = `Letter ${letter}`;
      });
      elements.alphabet.append(tile);
    });
  }

  function stopPlayback() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    playing = false;
  }

  function play() {
    if (!target) return;
    stopPlayback();
    playing = true;
    elements.replayButton.disabled = true;
    elements.hint.textContent = "Watch carefully…";
    show("·");
    let index = 0;

    function showNextLetter() {
      if (!playing) return;
      if (index < target.length) {
        show(target[index]);
        index += 1;
        timer = setTimeout(showNextLetter, Number(elements.speed.value));
        return;
      }

      playing = false;
      timer = null;
      show("?");
      elements.hint.textContent = "Now type what you saw!";
      elements.replayButton.disabled = false;
      elements.guess.focus();
    }

    timer = setTimeout(showNextLetter, 450);
  }

  function newWord() {
    let next;
    if (elements.mode.value === "letters") {
      next = alphabet[Math.floor(Math.random() * alphabet.length)];
    } else {
      const length = elements.length.value === "mix"
        ? [2, 3, 4][Math.floor(Math.random() * 3)]
        : Number(elements.length.value);
      const pool = wordBank[length];
      let index = Math.floor(Math.random() * pool.length);
      next = pool[index].toUpperCase();
      if (next === lastWord && pool.length > 1) {
        index = (index + 1) % pool.length;
        next = pool[index].toUpperCase();
      }
    }

    lastWord = next;
    target = next;
    answered = false;
    elements.guess.value = "";
    elements.feedback.textContent = "Type your guess and press Check answer.";
    elements.feedback.className = "finger-feedback";
    elements.revealButton.disabled = false;
    play();
  }

  function checkAnswer() {
    if (!target) {
      elements.feedback.textContent = "Start by clicking New word.";
      elements.feedback.className = "finger-feedback bad";
      return;
    }

    const guess = elements.guess.value.trim().toUpperCase();
    if (!guess) {
      elements.feedback.textContent = "Please type your answer before checking.";
      elements.feedback.className = "finger-feedback bad";
      elements.guess.focus();
      return;
    }
    if (answered) {
      elements.feedback.textContent = "You already checked this word. Click New word for another round.";
      elements.feedback.className = "finger-feedback";
      return;
    }

    if (playing) {
      stopPlayback();
      elements.replayButton.disabled = false;
      show("?");
      elements.hint.textContent = "Answer checked";
    }

    answered = true;
    total += 1;
    const isCorrect = guess === target;
    if (isCorrect) correct += 1;
    elements.feedback.textContent = isCorrect
      ? `✓ Correct! The word was ${target}. Great job!`
      : `✗ Incorrect. You typed ${guess}. The correct word was ${target}.`;
    elements.feedback.className = `finger-feedback ${isCorrect ? "ok" : "bad"}`;
    elements.score.textContent = `Score: ${correct} / ${total}`;
  }

  elements.speed.addEventListener("input", () => {
    const seconds = Number(elements.speed.value) / 1000;
    elements.speedLabel.textContent =
      `${Number.isInteger(seconds) ? seconds.toFixed(1) : seconds.toFixed(2)} seconds / letter`;
  });
  elements.newButton.addEventListener("click", newWord);
  elements.replayButton.addEventListener("click", play);
  elements.revealButton.addEventListener("click", () => {
    stopPlayback();
    show("?");
    elements.hint.textContent = `Answer: ${target}`;
    elements.replayButton.disabled = false;
    elements.feedback.textContent = `The answer was ${target}.`;
    elements.feedback.className = "finger-feedback";
  });
  elements.checkButton.addEventListener("click", checkAnswer);
  elements.form.addEventListener("submit", event => {
    event.preventDefault();
    checkAnswer();
  });

  renderGallery();
  elements.newButton.disabled = true;
  fetch("assets/fingerspelling/words.json")
    .then(response => {
      if (!response.ok) throw new Error(`Could not load the word list (${response.status}).`);
      return response.json();
    })
    .then(data => {
      if ([2, 3, 4].some(length =>
        !Array.isArray(data[length]) || data[length].length === 0 ||
        data[length].some(word => typeof word !== "string" || !/^[a-z]+$/i.test(word))
      )) {
        throw new Error("The word list is incomplete or invalid.");
      }
      wordBank = data;
      elements.newButton.disabled = false;
    })
    .catch(error => {
      elements.feedback.textContent = `The quiz could not load its word list. ${error.message}`;
      elements.feedback.className = "finger-feedback bad";
    });
})();
