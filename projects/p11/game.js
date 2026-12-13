/* No analytics, network requests, personal identifiers, or automatic data saving. */
(function () {
  'use strict';
  const app = document.getElementById('app');
  const study = window.MuseumStudy;
  const STORAGE_KEY = 'unreliable-memories.sessions.v1';
  const OBSERVE_MS = 35000;
  const WITNESS_MS = 20000;
  let session = null,
    questions = [],
    questionIndex = 0,
    selected = null,
    confidence = null;
  let phase = 'intro',
    timer = null,
    deadline = 0,
    phaseStarted = 0,
    questionStarted = 0,
    hiddenAt = null;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  } [c]));
  const button = (id, label, primary = true) => `<button id="${id}" class="${primary ? 'primary' : 'secondary'}" type="button">${label}</button>`;
  const on = (id, fn) => document.getElementById(id).addEventListener('click', fn);

  function screen(html) {
    app.innerHTML = html;
    window.scrollTo(0, 0);
    const title = app.querySelector('h1,h2');
    if (title) {
      title.tabIndex = -1;
      title.focus({
        preventScroll: true
      });
    }
  }

  function top(current) {
    return `<div class="stage-top"><p class="eyebrow">CASE FILE · THE MOONLIT GALLERY</p><nav class="steps" aria-label="Game progress">${['Observe', 'Listen', 'Remember', 'Reflect'].map((s, i) => `<span class="${i === current ? 'active' : ''}" ${i === current ? 'aria-current="step"' : ''}>${s}</span>`).join('')}</nav></div>`;
  }

  function lobby() {
    return `<svg class="gallery-svg" viewBox="0 0 700 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="An illuminated archway into a quiet museum">
    <defs><linearGradient id="lobby-wall" x2="0" y2="1"><stop stop-color="#314f45"/><stop offset="1" stop-color="#142c28"/></linearGradient><linearGradient id="door-light" x2="0" y2="1"><stop stop-color="#d0b879"/><stop offset="1" stop-color="#535845"/></linearGradient><radialGradient id="lobby-glow"><stop stop-color="#ecd594" stop-opacity=".35"/><stop offset="1" stop-color="#ecd594" stop-opacity="0"/></radialGradient></defs>
    <path fill="url(#lobby-wall)" d="M0 0H700V560H0z"/><ellipse cx="350" cy="245" rx="290" ry="290" fill="url(#lobby-glow)"/>
    <path d="M0 435H700V560H0z" fill="#24332d"/><g stroke="#71806b" stroke-opacity=".25"><path d="M350 435L50 560M350 435L650 560M0 490H700M0 540H700"/></g>
    <g fill="none" stroke="#a19b74" stroke-opacity=".35"><path d="M25 35H675V420H25zM40 50H660V405H40zM65 85H175V350H65zM525 85H635V350H525z"/></g>
    <path d="M208 435V203A142 142 0 0 1 492 203V435" fill="#192d28" stroke="#9c946c" stroke-width="3"/>
    <path d="M225 435V205A125 125 0 0 1 475 205V435" fill="url(#door-light)" stroke="#cec18c" stroke-width="2"/>
    <path d="M244 435V209A106 106 0 0 1 456 209V435z" fill="#38463a"/>
    <path d="M244 435V209A106 106 0 0 1 350 103V435z" fill="#324b40"/>
    <path d="M255 222H335V414H255zM365 222H445V414H365z" fill="none" stroke="#9d9a72" stroke-opacity=".6"/>
    <path d="M350 104V435" stroke="#c7ae74"/><g fill="#d3bd7f"><circle cx="336" cy="320" r="4"/><circle cx="364" cy="320" r="4"/></g>
    <path d="M207 435H493L511 447H189z" fill="#8c8b6b"/><path d="M189 447H511L533 461H167z" fill="#606e57"/>
    <g fill="#c6b47f"><path d="M101 181H121V186H101zM579 181H599V186H579z"/><path d="M108 186H114V224H108zM586 186H592V224H586z"/></g>
    <g fill="#f2dc99"><ellipse cx="111" cy="171" rx="7" ry="15"/><ellipse cx="589" cy="171" rx="7" ry="15"/></g>
    <text x="350" y="67" text-anchor="middle" fill="#d2c28f" font-family="Georgia,serif" font-size="14" letter-spacing="6"></text>
    <path d="M296 489H404" stroke="#d2ba7e" stroke-opacity=".5"/>
    </svg>`;
  }

  function intro() {
    clearInterval(timer);
    phase = 'intro';
    session = null;
    // Initial html inserted here
    screen(`<section class="intro-grid"><div class="intro-copy"><p class="eyebrow">THE MUSEUM IS CLOSING. YOUR CASE IS OPEN.</p><h1>Every memory<br>leaves a <em>trace.</em></h1><p class="lede">One quiet gallery. One witness. Eight details to piece back together. Step inside, look closely, and discover what stays with you.</p><div class="meta-row"><span>About 3 minutes</span></div><label class="consent-line"><input type="checkbox" id="consent"> <span>I want to take part in this classroom memory activity. I can leave at any time; my answers stay in this tab unless I choose to save or download them.</span></label><div class="actions">${button('enter', 'Enter the museum')}</div><p class="privacy">No name or account needed. Some details about the activity are explained afterward. For a first visit, save the research notes until the end.</p></div><div class="intro-art">${lobby()}<div class="art-caption"><span>THE MOONLIT GALLERY</span><b>AFTER HOURS</b></div></div></section><section class="chapter-strip" aria-label="How to play"><div><div class="chapter-label">OBSERVE</div><h3>Take in the scene.</h3><p>You have 35 seconds to look around.</p></div><div><div class="chapter-label">LISTEN</div><h3>Read a witness account.</h3><p>A visitor shares what they remember.</p></div><div><div class="chapter-label">REMEMBER</div><h3>Rebuild the evidence.</h3><p>Choose your answers. Rate your certainty.</p></div></section>`);
    const enter = document.getElementById('enter');
    enter.disabled = true;
    document.getElementById('consent').addEventListener('change', e => {
      enter.disabled = !e.target.checked;
    });
    on('enter', start);
  }

  function start() {
    const bytes = new Uint32Array(2);
    crypto.getRandomValues(bytes);
    session = {
      meta: {
        study_version: study.version,
        session_id: 'M-' + Array.from(bytes, n => n.toString(16).padStart(8, '0')).join(''),
        started_at_utc: new Date().toISOString(),
        condition: study.conditions[Math.floor(Math.random() * study.conditions.length)],
        observation_planned_ms: OBSERVE_MS,
        witness_planned_ms: WITNESS_MS,
        hidden_events: 0,
        hidden_ms: 0,
        viewport_width: window.innerWidth,
        viewport_height: window.innerHeight
      },
      responses: []
    };
    questions = study.shuffle(study.items).map(item => ({
      ...item,
      options: [...study.shuffle(item.options), "I don't remember"]
    }));
    questionIndex = 0;
    hiddenAt = null;
    observe();
  }

  function timed(duration, next) {
    phaseStarted = performance.now();
    deadline = phaseStarted + duration;
    const tick = () => {
      const remaining = Math.max(0, deadline - performance.now());
      const label = document.getElementById('seconds');
      if (label) label.textContent = Math.ceil(remaining / 1000);
      const bar = document.getElementById('time-progress');
      if (bar) bar.style.width = (100 * (1 - remaining / duration)) + '%';
      if (!remaining) {
        clearInterval(timer);
        next();
      }
    };
    timer = setInterval(tick, 100);
    tick();
  }

  function timerBox(seconds) {
    return `<div class="timer" role="timer" aria-label="Seconds remaining"><strong id="seconds">${seconds}</strong><span>SECONDS LEFT</span></div>`;
  }

  function observe() {
    phase = 'observe';
    screen(`${top(0)}<div class="stage-heading"><div><h2>A moment in the gallery.</h2><p>Look carefully at the whole room. The doors close after 35 seconds.</p></div>${timerBox(35)}</div><div class="scene-frame">${window.museumScene()}</div><div class="progress-track"><div id="time-progress" class="progress-fill"></div></div><p class="hint">Keep this tab visible. Let your memory do the work; avoid notes or screenshots.</p>`);
    timed(OBSERVE_MS, () => {
      session.meta.observation_actual_ms = Math.round(performance.now() - phaseStarted);
      witness();
    });
  }

  function witness() {
    phase = 'witness';
    screen(`${top(1)}<div class="stage-heading"><div><h2>Someone else was there.</h2><p>Read the visitor's account. Your reconstruction begins in 20 seconds.</p></div>${timerBox(20)}</div><div class="witness-layout"><aside class="witness-person"><div class="avatar" aria-hidden="true">E</div><div><p class="eyebrow">WITNESS ACCOUNT</p><h3>Ellis, a visitor</h3><p>Recorded after leaving the gallery.<br>A fictional character in this case.</p></div></aside><article class="paper"><p class="eyebrow">VISITOR STATEMENT · 01</p><blockquote>“${study.statements[session.meta.condition]}”</blockquote><div class="paper-footer">END OF STATEMENT</div></article></div><div class="progress-track"><div id="time-progress" class="progress-fill"></div></div>`);
    timed(WITNESS_MS, () => {
      session.meta.witness_actual_ms = Math.round(performance.now() - phaseStarted);
      question();
    });
  }

  function question() {
    phase = 'question';
    selected = null;
    confidence = null;
    const item = questions[questionIndex];
    screen(`${top(2)}<section class="test-layout"><p class="question-count">EVIDENCE ${questionIndex + 1} OF ${questions.length}</p><h2>${item.question}</h2><p>Answer from the gallery you saw, then rate your confidence.</p><div class="options" role="group" aria-label="Your answer">${item.options.map((answer, i) => `<button type="button" class="option" data-option="${i}" aria-pressed="false">${answer}</button>`).join('')}</div><fieldset class="confidence"><legend>How confident are you that your answer is correct?</legend><div class="confidence-buttons">${[0,25,50,75,100].map(n => `<button type="button" data-confidence="${n}" aria-pressed="false">${n}%</button>`).join('')}</div><div class="scale-labels"><span>Not at all certain</span><span>Completely certain</span></div></fieldset><div class="question-bottom"><p>No time limit. Your first submitted answer is final.</p>${button('submit-answer', questionIndex === questions.length - 1 ? 'Finish reconstruction' : 'Save answer')}</div><div class="progress-track"><div class="progress-fill" style="width:${questionIndex / questions.length * 100}%"></div></div></section>`);
    const submit = document.getElementById('submit-answer');
    submit.disabled = true;

    function update() {
      submit.disabled = selected === null || confidence === null;
    }
    app.querySelectorAll('[data-option]').forEach(el => el.addEventListener('click', () => {
      selected = Number(el.dataset.option);
      app.querySelectorAll('[data-option]').forEach(b => {
        const active = b === el;
        b.classList.toggle('selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      update();
    }));
    app.querySelectorAll('[data-confidence]').forEach(el => el.addEventListener('click', () => {
      confidence = Number(el.dataset.confidence);
      app.querySelectorAll('[data-confidence]').forEach(b => {
        const active = b === el;
        b.classList.toggle('selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      update();
    }));
    on('submit-answer', submitAnswer);
    questionStarted = performance.now();
  }

  function submitAnswer() {
    if (selected === null || confidence === null || phase !== 'question') return;
    const item = questions[questionIndex];
    const answer = item.options[selected];
    session.responses.push({
      question_number: questionIndex + 1,
      item_id: item.id,
      item_type: item.type,
      question: item.question,
      option_order: JSON.stringify(item.options),
      selected_answer: answer,
      correct_answer: item.correct,
      lure_answer: item.lure || '',
      correct: Number(answer === item.correct),
      lure_selected: Number(answer === item.lure),
      misleading_endorsement: item.type === 'target' && session.meta.condition === 'misleading' ? Number(answer === item.lure) : '',
      confidence_pct: confidence,
      response_ms: Math.round(performance.now() - questionStarted)
    });
    questionIndex++;
    if (questionIndex < questions.length) question();
    else finish();
  }

  function readSaved() {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved) || saved.some(s => !s.meta || !Array.isArray(s.responses))) throw new Error('Invalid saved data');
    return saved;
  }

  function download(sessions, filename) {
    const blob = new Blob([study.csv(sessions)], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function finish() {
    phase = 'results';
    session.meta.completed_at_utc = new Date().toISOString();
    const score = study.score(session.responses);
    const explanations = {
      accurate: 'Your witness accurately described four details: the blue vase, owl statue, crescent moon, and brass key. This condition provides a comparison for the misleading and neutral accounts.',
      misleading: 'Your witness changed four details: the blue vase became amber, the owl became a cat, the crescent moon became a sun, and the brass key became a book. Those changes were deliberate parts of the experiment.',
      neutral: 'Your witness described the visit without mentioning any of the eight tested details. This condition provides a baseline for comparison with the accurate and misleading accounts.'
    };
    screen(`${top(3)}<section class="results-title"><p class="eyebrow">CASE CLOSED · MEMORY REOPENED</p><h1>What stayed.<br>What <em>shifted.</em></h1><p>You reconstructed ${score.correct} of ${score.total} details correctly. Now, here is the part of the story you weren't told.</p></section><div class="stats"><div class="stat"><strong>${score.correct}/${score.total}</strong><span>Details recalled correctly</span></div><div class="stat"><strong>${score.confidence}%</strong><span>Average reported confidence</span></div><div class="stat"><strong>${score.lures}/4</strong><span>Target lure choices selected</span></div></div><section class="result-layout"><div><h3>Your witness was ${session.meta.condition}.</h3><p>${explanations[session.meta.condition]}</p><div class="note"><p>This activity explores the <strong>misinformation effect</strong>: whether information encountered after an event influences later reports of it.</p><p>A wrong answer cannot tell us whether a memory changed, a player guessed, or they relied on the witness. Your score is not a measure of intelligence or a diagnosis.</p></div><p style="margin-top:20px">${score.targetCorrect}/4 target details and ${score.controlCorrect}/4 control details were correct. A target lure is one of the four alternative details used by the misleading witness; it can also be selected by chance in other conditions.</p>${session.meta.hidden_events ? `<p class="warning">This tab was hidden ${session.meta.hidden_events} time(s). The exported data flags these interruptions for review.</p>` : ''}<a href="research.html" target="_blank" rel="noopener">Explore the research question and variables</a></div><aside class="data-box"><p class="eyebrow">YOUR CASE RECORD</p><h3>Keep the evidence.</h3><p>Nothing has been saved automatically. Download this session, or choose to save it in this browser for a class dataset. Saved sessions stay on this device and browser.</p><div class="actions">${button('download-current', 'Download this session')}${button('save-session', 'Save in this browser', false)}</div><div class="actions">${button('download-all', 'Export saved sessions', false)}${button('delete-session', 'Remove this saved session', false)}</div><p id="data-status" class="status" role="status"></p><p class="small">Session ${escape(session.meta.session_id)}<br>Each download contains one CSV row per question.</p></aside></section><details><summary>Compare your answers with the original evidence</summary><div class="table-wrap"><table><thead><tr><th>Detail</th><th>Your answer</th><th>Original evidence</th><th>Confidence</th></tr></thead><tbody>${session.responses.map(r => `<tr><td>${escape(r.item_id)}</td><td class="${r.correct ? 'good' : 'miss'}">${escape(r.selected_answer)} ${r.correct ? '✓' : '—'}</td><td>${escape(r.correct_answer)}</td><td>${r.confidence_pct}%</td></tr>`).join('')}</tbody></table></div></details><details><summary>Reopen the original gallery</summary><div class="scene-frame" style="margin-top:20px">${window.museumScene()}</div></details><div class="actions">${button('restart', 'Start a new visitor session', false)}<span class="small" style="color:var(--muted)">Repeat play is practice, not a fresh first-time observation.</span></div>`);
    const status = document.getElementById('data-status');
    on('download-current', () => {
      download([session], session.meta.session_id + '.csv');
      status.textContent = 'Your session CSV download has started.';
    });
    on('save-session', () => {
      try {
        const saved = readSaved();
        if (!saved.some(s => s.meta.session_id === session.meta.session_id)) {
          saved.push(session);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        }
        status.textContent = 'Session saved. This browser holds ' + saved.length + ' session(s).';
      } catch (_) {
        status.textContent = 'Browser storage is unavailable or contains unreadable data. You can still download this session.';
      }
    });
    on('download-all', () => {
      try {
        const saved = readSaved();
        if (!saved.length) {
          status.textContent = 'No saved sessions yet. Save this session first.';
          return;
        }
        download(saved, 'museum-saved-sessions.csv');
        status.textContent = 'Exported ' + saved.length + ' saved session(s).';
      } catch (_) {
        status.textContent = 'Saved sessions could not be read. You can still download this session.';
      }
    });
    on('delete-session', () => {
      try {
        const saved = readSaved();
        const remaining = saved.filter(s => s.meta.session_id !== session.meta.session_id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
        status.textContent = remaining.length === saved.length ? 'This session was not saved in this browser.' : 'This session was removed from browser storage. Your current results remain available in this tab.';
      } catch (_) {
        status.textContent = 'Browser storage could not be updated.';
      }
    });
    on('restart', () => {
      if (confirm('Start a new visitor session? Download or save these results first if you want to keep them.')) intro();
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (!session || phase === 'intro' || phase === 'results') return;
    if (document.hidden) {
      hiddenAt = performance.now();
      session.meta.hidden_events++;
    } else if (hiddenAt !== null) {
      session.meta.hidden_ms += Math.round(performance.now() - hiddenAt);
      hiddenAt = null;
    }
  });
  window.addEventListener('beforeunload', event => {
    if (session && phase !== 'intro' && phase !== 'results') {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  intro();
})();