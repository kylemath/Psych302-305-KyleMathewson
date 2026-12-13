// Perceptual Load Search Task｜Full Fixed Version
let state = "intro";

const CONDITIONS = [
  { condName: "A", loadLabel: "high_load", target: "A", distIsLetter: true },
  { condName: "B", loadLabel: "low_load", target: "A", distIsLetter: false }
];

let currentCondIdx = 0;
let practiceN = 6;
let formalPerCond = 12;
let trialCounter = 0;
let inPracticeBlock = true;

let results = [];
let stimulusArray = [];
let trialStartTime;
let waitUntil;
let feedbackMsg, feedbackEnd;

let itemSpacing = 44;
let distractorNumber = 10;
let clickRadius = 16;


function fitWidth() {
  return min(windowWidth - 30, 720);
}

function setup() {
  createCanvas(fitWidth(), 460);
  textFont("system-ui");
  textSize(20);
}

function windowResized() {
  resizeCanvas(fitWidth(), 460);
}


function makeTrialDisplay() {
  stimulusArray = [];
  let cond = CONDITIONS[currentCondIdx];
  let poolLetters = ["k", "c", "m", "s", "t", "r"];
  let posList = [];

  function farEnough(nx, ny) {
    for (let p of posList) {
      if (dist(nx, ny, p.x, p.y) < itemSpacing) return false;
    }
    return true;
  }

  // target
  let tx, ty;
  let attempts = 0;
  do {
    tx = random(60, width - 60);
    ty = random(80, height - 70);
    attempts++;
  } while (!farEnough(tx, ty) && attempts < 500);
  posList.push({ x: tx, y: ty });
  stimulusArray.push({
    x: tx, y: ty, kind: "target", content: cond.target
  });

  // distractors
  for (let d = 0; d < distractorNumber; d++) {
    let dx, dy;
    attempts = 0;
    do {
      dx = random(60, width - 60);
      dy = random(80, height - 70);
      attempts++;
    } while (!farEnough(dx, dy) && attempts < 500);
    posList.push({ x: dx, y: dy });

    let distContent;
    if (cond.distIsLetter) {
      distContent = random(poolLetters);
    } else {
      distContent = random(["circle", "square"]);
    }
    stimulusArray.push({
      x: dx, y: dy, kind: "distractor", content: distContent
    });
  }
}


function drawStimSet() {
  textAlign(CENTER, CENTER);
  for (let it of stimulusArray) {
    fill(255);
    if (it.content === "circle") {
      ellipse(it.x, it.y, 22, 22);
    } else if (it.content === "square") {
      rectMode(CENTER);
      rect(it.x, it.y, 20, 20);
    } else {
      text(it.content, it.x, it.y);
    }
  }
}


function statsString(arr) {
  if (arr.length === 0) return "N/A";
  let n = arr.length;
  let m = arr.reduce((a, b) => a + b, 0) / n;
  let s = sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / n);
  return `Mean = ${round(m)} ms, SD = ${round(s)}`;
}


// p5 native save() for csv
function exportAllData() {
  let lines = [];
  lines.push("trialNum,condition,load_type,rt,correct,anticipation");
  for(let row of results){
    lines.push(`${row.trialNum},${row.cond},${row.load},${row.rt},${row.correct},${row.anti}`);
  }
  saveStrings(lines,"load_search_data","csv");
}


function drawButton(x, y, w, h, label) {
  fill(70, 110, 210);
  rectMode(CORNER);
  rect(x, y, w, h, 6);
  fill(255);
  textAlign(CENTER, CENTER);
  text(label, x + w / 2, y + h / 2);
}

function hitButton(mx, my, bx, by, bw, bh) {
  return mx > bx && mx < bx + bw && my > by && my < by + bh;
}


function handleResponse() {
  let rt = millis() - trialStartTime;
  let foundTargetClick = false;

  for (let it of stimulusArray) {
    if (dist(mouseX, mouseY, it.x, it.y) < clickRadius) {
      if (it.kind === "target") {
        foundTargetClick = true;
      }
    }
  }

  let isAnticipate = rt < 120;
  let cond = CONDITIONS[currentCondIdx];

  results.push({
    trialNum: trialCounter,
    cond: cond.condName,
    load: cond.loadLabel,
    rt: rt,
    correct: foundTargetClick ? 1 : 0,
    anti: isAnticipate ? 1 : 0
  });

  if (isAnticipate) {
    feedbackMsg = "Too early! Anticipatory click.";
  } else if (!foundTargetClick) {
    feedbackMsg = "Wrong! That was not the letter A.";
  } else {
    feedbackMsg = `Correct! RT: ${rt} ms`;
  }
  feedbackEnd = millis() + 900;
  state = "feedback";
}


function nextTrial() {
  trialCounter++;

  if (inPracticeBlock && trialCounter > practiceN) {
    inPracticeBlock = false;
    trialCounter = 1;
  }

  if (!inPracticeBlock && trialCounter > formalPerCond) {
    trialCounter = 1;
    currentCondIdx++;
    if (currentCondIdx >= CONDITIONS.length) {
      state = "done";
      return;
    }
  }

  waitUntil = millis() + random(900, 2300);
  state = "wait";
}


function startExperiment() {
  results = [];
  currentCondIdx = 0;
  trialCounter = 0;
  inPracticeBlock = true;
  nextTrial();
}


function draw() {
  background(6, 8, 14);
  textAlign(CENTER, CENTER);

  if (state === "intro") {
    fill(255);
    textSize(20);
    text("🔍 Perceptual Load Search Task", width / 2, 60);
    textSize(13);
    text("Find and click the letter A!\nCondition A: High load (distractors = other letters)\nCondition B: Low load (distractors = shapes)", width / 2, 115);
    drawButton(width / 2 - 65, 170, 130, 44, "START");
  } else if (state === "wait") {
    fill(170);
    text("Ready... waiting for stimuli!", width / 2, height / 2);
    if (millis() > waitUntil) {
      makeTrialDisplay();
      trialStartTime = millis();
      state = "stim";
    }
  } else if (state === "stim") {
    drawStimSet();
  } else if (state === "feedback") {
    fill(255);
    textSize(15);
    text(feedbackMsg, width / 2, height / 2 - 25);
    if (millis() > feedbackEnd) {
      nextTrial();
    }
  } else if (state === "done") {
    fill(255);
    textSize(18);
    text("Experiment Finished!", width / 2, 60);
    let validRT = results.filter(r => r.correct === 1 && r.anti === 0).map(r => r.rt);
    text(statsString(validRT), width / 2, 100);
    drawButton(width / 2 - 70, 160, 140, 44, "Export CSV");
  }
}


function mousePressed() {
  if (state === "intro") {
    if (hitButton(mouseX, mouseY, width / 2 - 65, 170, 130, 44)) {
      startExperiment();
    }
  } else if (state === "stim") {
    handleResponse();
  } else if (state === "done") {
    if (hitButton(mouseX, mouseY, width / 2 - 70, 160, 140, 44)) {
      exportAllData();
    }
  }
}
