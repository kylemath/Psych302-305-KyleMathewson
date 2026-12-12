const VIDEO_ID = "EvNRVV0hNYo";
    const STORAGE_KEY = "love-in-sign-number-lesson";
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const instructions = {
      1: "Raise your index finger. Fold the other three fingers and tuck your thumb.",
      2: "Raise your index and middle fingers. Fold the other fingers and keep the two raised fingers apart.",
      3: "Raise your thumb, index and middle fingers. Fold your ring and pinky fingers.",
      4: "Raise your index, middle, ring and pinky fingers. Fold your thumb across your palm.",
      5: "Raise and spread all five fingers.",
      6: "Raise your fingers and touch your thumb to your pinky fingertip.",
      7: "Raise your fingers and touch your thumb to your ring fingertip.",
      8: "Raise your fingers and touch your thumb to your middle fingertip.",
      9: "Raise your fingers and touch your thumb to your index fingertip.",
      10: "Make a fist, raise your thumb and wag it side to side."
    };

    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const videoGate = document.getElementById("videoGate");
    const videoBox = document.getElementById("videoBox");
    const videoStatus = document.getElementById("videoStatus");
    const videoError = document.getElementById("videoError");
    const confirmVideoButton = document.getElementById("confirmVideo");
    const startPracticeButton = document.getElementById("startPractice");
    const numberComplete = document.getElementById("numberComplete");
    const numberGrid = document.getElementById("numberGrid");
    const numberNav = document.getElementById("numberNav");
    const previousNumberButton = document.getElementById("previousNumber");
    const nextNumberButton = document.getElementById("nextNumber");
    const progress = document.getElementById("progress");
    const backToNumbersButton = document.getElementById("backToNumbers");
    const practiceSection = document.getElementById("practice");
    const numberTitle = document.getElementById("numberTitle");
    const instruction = document.getElementById("instruction");
    const palmGuidance = document.getElementById("palmGuidance");
    const toggleCameraButton = document.getElementById("toggleCamera");
    const cameraVideo = document.getElementById("cameraVideo");
    const cameraCanvas = document.getElementById("cameraCanvas");
    const cameraContext = cameraCanvas.getContext("2d");
    const placeholder = document.getElementById("placeholder");
    const status = document.getElementById("status");
    const error = document.getElementById("error");
    const feedback = document.getElementById("feedback");
    const numberButtons = new Map();

    let videoCompleted = false;
    let practiceStarted = false;
    let youtubeApiPromise = null;
    let youtubePlayer = null;
    let currentNumber = null;
    const completedNumbers = new Set();
    let stream = null;
    let running = false;
    let rafId = null;
    let lastVideoTime = -1;
    let handLandmarker = null;
    let handConnections = null;
    let drawing = null;
    let candidateNumber = null;
    let candidateFrames = 0;
    let recognizedNumber = null;
    let thumbLastX = null;
    let thumbDirection = 0;
    let thumbReversals = 0;
    let thumbScale = 1;

    function showVideoError(caught) {
      console.error(caught);
      videoStatus.textContent = "The embedded video couldn't confirm when it ends.";
      videoError.textContent = "Open the lesson on YouTube, watch it, then confirm below.";
      confirmVideoButton.style.display = "inline-block";
    }

    function loadYouTubeAPI() {
      if (window.YT?.Player) return Promise.resolve(window.YT);
      if (!youtubeApiPromise) {
        youtubeApiPromise = new Promise((resolve, reject) => {
          const previousReady = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = () => {
            try {
              if (typeof previousReady === "function") previousReady();
              resolve(window.YT);
            } catch (caught) {
              reject(caught);
            }
          };
          const script = document.createElement("script");
          script.src = "https://www.youtube.com/iframe_api";
          script.onerror = () => reject(new Error("The YouTube player API could not be loaded."));
          document.head.appendChild(script);
        });
      }
      return youtubeApiPromise;
    }

    function saveProgress() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          videoCompleted,
          completedNumbers: numbers.filter(number => completedNumbers.has(number))
        }));
      } catch (caught) {
        console.error(caught);
        error.textContent = "Progress couldn't be saved and may not be here next time.";
      }
    }

    function loadProgress() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return;
        const data = JSON.parse(saved);
        if (typeof data.videoCompleted !== "boolean" ||
            !Array.isArray(data.completedNumbers) ||
            data.completedNumbers.length > numbers.length ||
            data.completedNumbers.some((number, index) => number !== numbers[index]) ||
            (!data.videoCompleted && data.completedNumbers.length > 0)) {
          throw new Error("Saved number progress has an invalid format.");
        }
        videoCompleted = data.videoCompleted;
        data.completedNumbers.forEach(number => completedNumbers.add(number));
      } catch (caught) {
        console.error(caught);
        videoError.textContent = "Saved number progress couldn't be read. You can start the lesson again.";
      }
    }

    function markVideoComplete() {
      if (videoCompleted) return;
      videoCompleted = true;
      videoError.textContent = "";
      confirmVideoButton.style.display = "none";
      saveProgress();
      renderMenu();
    }

    async function initializeVideo() {
      if (youtubePlayer || videoCompleted) return;
      videoStatus.textContent = "Loading the numbers lesson video...";
      try {
        const YT = await loadYouTubeAPI();
        youtubePlayer = new YT.Player("numberVideoPlayer", {
          width: "100%",
          height: "100%",
          videoId: VIDEO_ID,
          playerVars: { enablejsapi: 1, playsinline: 1, rel: 0, origin: location.origin },
          events: {
            onReady: () => { videoStatus.textContent = "Watch the complete video to unlock numbers practice."; },
            onStateChange: event => {
              if (event.data === YT.PlayerState.ENDED) markVideoComplete();
            },
            onError: event => showVideoError(new Error("YouTube player error " + event.data))
          }
        });
      } catch (caught) {
        youtubeApiPromise = null;
        showVideoError(caught);
      }
    }

    function renderMenu() {
      practiceSection.style.display = "none";
      numberNav.style.display = "none";
      backToNumbersButton.style.display = "none";
      numberGrid.style.display = "none";
      const allComplete = completedNumbers.size === numbers.length;
      numberComplete.style.display = allComplete ? "block" : "none";
      videoGate.style.display = allComplete ? "none" : "block";
      if (allComplete) {
        document.getElementById("chooseNumber").textContent = "Choose any number to practice.";
        document.getElementById("chooseNumber").style.display = "block";
        numberGrid.style.display = "grid";
        updateNumberAccess();
        return;
      }
      document.getElementById("chooseNumber").style.display = "none";
      if (videoCompleted) {
        videoBox.style.display = "none";
        videoStatus.textContent = "Lesson complete. Your ordered practice is saved.";
        startPracticeButton.disabled = false;
        startPracticeButton.textContent = completedNumbers.size
          ? `Continue with number ${completedNumbers.size + 1}`
          : "Start ordered practice at 1";
        confirmVideoButton.style.display = "none";
      } else {
        videoBox.style.display = "block";
        videoStatus.textContent = "Watch the complete video to unlock numbers 1–10.";
        startPracticeButton.disabled = true;
        startPracticeButton.textContent = "Finish the video to unlock practice";
        initializeVideo();
      }
      updateNumberAccess();
    }

    function canOpenNumber(number) {
      return videoCompleted && (completedNumbers.size === numbers.length ||
        (practiceStarted && number <= completedNumbers.size + 1));
    }

    function updateNumberAccess() {
      const allComplete = completedNumbers.size === numbers.length;
      numberComplete.style.display = allComplete ? "block" : "none";
      for (const number of numbers) {
        numberButtons.get(number).disabled = !videoCompleted ||
          (!allComplete && (!practiceStarted || number > completedNumbers.size + 1));
      }
    }

    function resetRecognition() {
      candidateNumber = null;
      candidateFrames = 0;
      recognizedNumber = null;
      thumbLastX = null;
      thumbDirection = 0;
      thumbReversals = 0;
      thumbScale = 1;
      feedback.textContent = "";
      feedback.classList.remove("correct", "try-again");
    }

    function updateNavigator() {
      const active = currentNumber !== null;
      numberNav.style.display = active ? "flex" : "none";
      if (!active) return;
      const count = completedNumbers.size;
      previousNumberButton.disabled = currentNumber === 1;
      nextNumberButton.disabled =
        (currentNumber === 10 && count !== 10) ||
        (count !== 10 && !completedNumbers.has(currentNumber));
      previousNumberButton.textContent = currentNumber === 1
        ? "← Previous"
        : `← ${currentNumber - 1}`;
      nextNumberButton.textContent = currentNumber === 10
        ? (count === 10 ? "Choose any number →" : "Last number")
        : `Next: ${currentNumber + 1} →`;
      progress.textContent = count === 10
        ? "Numbers complete! 10/10"
        : `Number ${currentNumber} of 10 · ${count}/10 correct · ` +
          (completedNumbers.has(currentNumber) ? "Next is unlocked" : "Hold the correct sign to unlock Next");
    }

    function selectNumber(number) {
      if (!canOpenNumber(number)) return;
      currentNumber = number;
      numberGrid.style.display = "grid";
      practiceSection.style.display = "block";
      backToNumbersButton.style.display = "inline-block";
      numberComplete.style.display = completedNumbers.size === 10 ? "block" : "none";
      numberTitle.textContent = "Practice number " + number;
      instruction.textContent = instructions[number];
      palmGuidance.hidden = number > 5;
      for (const [value, button] of numberButtons) button.classList.toggle("active", value === number);
      resetRecognition();
      updateNavigator();
      updateNumberAccess();
      if (running) status.textContent = "Camera on. Show the sign for number " + number + ".";
    }

    function beginNumberPractice() {
      if (!videoCompleted) return;
      practiceStarted = true;
      videoGate.style.display = "none";
      numberGrid.style.display = "grid";
      backToNumbersButton.style.display = "inline-block";
      updateNumberAccess();
      selectNumber(completedNumbers.size + 1);
    }

    function showNumberMenu() {
      if (running) stopCamera();
      currentNumber = null;
      practiceStarted = false;
      for (const button of numberButtons.values()) button.classList.remove("active");
      renderMenu();
    }

    for (const number of numbers) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = String(number);
      button.addEventListener("click", () => selectNumber(number));
      numberGrid.appendChild(button);
      numberButtons.set(number, button);
    }
    loadProgress();
    renderMenu();

    startPracticeButton.addEventListener("click", beginNumberPractice);
    confirmVideoButton.addEventListener("click", markVideoComplete);
    backToNumbersButton.addEventListener("click", showNumberMenu);
    previousNumberButton.addEventListener("click", () => {
      if (currentNumber > 1) selectNumber(currentNumber - 1);
    });
    nextNumberButton.addEventListener("click", () => {
      if (!completedNumbers.has(currentNumber)) return;
      if (currentNumber < 10) selectNumber(currentNumber + 1);
      else if (completedNumbers.size === 10) showNumberMenu();
    });

    function isExtended(hand, tip, joint) {
      return d(hand[tip], hand[0]) > d(hand[joint], hand[0]) * 1.1;
    }
    function getFingerStates(hand) {
      return {
        index: isExtended(hand, 8, 6),
        middle: isExtended(hand, 12, 10),
        ring: isExtended(hand, 16, 14),
        pinky: isExtended(hand, 20, 18)
      };
    }
    function isThumbExtended(hand) {
      return d(hand[4], hand[0]) > d(hand[3], hand[0]) * 1.1;
    }
    function resetThumbMotion() {
      thumbLastX = null;
      thumbDirection = 0;
      thumbReversals = 0;
    }
    function recognizeNumber(hand) {
      const fingers = getFingerStates(hand);
      const fingerList = [fingers.index, fingers.middle, fingers.ring, fingers.pinky];
      const extended = fingerList.filter(Boolean).length;
      const thumbExtended = isThumbExtended(hand);
      const thumbOnly = extended === 0 && thumbExtended;
      if (!thumbOnly) resetThumbMotion();
      const scale = Math.max(d(hand[0], hand[9]), 0.001);
      const touchOptions = [
        { tip: 20, number: 6 },
        { tip: 16, number: 7 },
        { tip: 12, number: 8 },
        { tip: 8, number: 9 }
      ];

      if (extended >= 3) {
        const closestTouch = touchOptions
          .map(option => ({ ...option, distance: d(hand[4], hand[option.tip]) / scale }))
          .sort((a, b) => a.distance - b.distance)[0];
        if (closestTouch.distance < 0.55) return closestTouch.number;
      }
      if (fingers.index && fingers.middle && !fingers.ring && !fingers.pinky) {
        return thumbExtended ? 3 : 2;
      }
      if (fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) return 1;
      if (extended === 4) return thumbExtended ? 5 : 4;

      if (thumbOnly) {
        const x = (1 - hand[4].x) * cameraCanvas.width;
        thumbScale = scale * cameraCanvas.width;
        if (thumbLastX !== null) {
          const delta = x - thumbLastX;
          const direction = Math.abs(delta) > thumbScale * 0.12 ? Math.sign(delta) : 0;
          if (direction && thumbDirection && direction !== thumbDirection) thumbReversals++;
          if (direction) {
            thumbDirection = direction;
            thumbLastX = x;
          }
        } else {
          thumbLastX = x;
        }
        return thumbReversals >= 2 ? 10 : null;
      }
      return null;
    }

    function completeNumber(number) {
      if (number !== completedNumbers.size + 1) return;
      completedNumbers.add(number);
      saveProgress();
      updateNumberAccess();
      updateNavigator();
      if (completedNumbers.size === 10) {
        numberComplete.style.display = "block";
      }
    }

    async function loadHandLandmarker() {
      if (handLandmarker) return;
      status.textContent = "Loading MediaPipe hand tracking...";
      const mp = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
      const { FilesetResolver, HandLandmarker, DrawingUtils } = mp;
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
        },
        runningMode: "VIDEO",
        numHands: 1
      });
      handConnections = HandLandmarker.HAND_CONNECTIONS;
      drawing = new DrawingUtils(cameraContext);
    }

    async function startCamera() {
      error.textContent = "";
      toggleCameraButton.disabled = true;
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("This browser doesn't provide camera access.");
        }
        status.textContent = "Requesting camera access...";
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 24, max: 30 } }
        });
        cameraVideo.srcObject = stream;
        await new Promise(resolve => {
          if (cameraVideo.readyState >= 2) resolve();
          else cameraVideo.onloadeddata = resolve;
        });
        cameraCanvas.width = cameraVideo.videoWidth;
        cameraCanvas.height = cameraVideo.videoHeight;
        document.getElementById("cameraWrap").style.aspectRatio =
          cameraCanvas.width + " / " + cameraCanvas.height;
        await loadHandLandmarker();
        placeholder.style.display = "none";
        running = true;
        toggleCameraButton.textContent = "Turn camera off";
        status.textContent = "Camera on. Show the sign for number " + currentNumber + ".";
        lastVideoTime = -1;
        loop();
      } catch (caught) {
        console.error(caught);
        error.textContent = "Couldn't start camera practice: " +
          (caught.name ? caught.name + " - " : "") + caught.message;
        stopCamera();
      } finally {
        toggleCameraButton.disabled = false;
      }
    }

    function stopCamera() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach(track => track.stop());
      stream = null;
      cameraVideo.srcObject = null;
      cameraContext.clearRect(0, 0, cameraCanvas.width, cameraCanvas.height);
      placeholder.style.display = "flex";
      toggleCameraButton.textContent = "Turn camera on";
      status.textContent = "Camera is off.";
      resetRecognition();
    }

    toggleCameraButton.addEventListener("click", () => {
      if (running) stopCamera();
      else startCamera();
    });

    function loop() {
      if (!running) return;
      if (cameraVideo.currentTime !== lastVideoTime) {
        lastVideoTime = cameraVideo.currentTime;
        const now = performance.now();
        cameraContext.drawImage(cameraVideo, 0, 0, cameraCanvas.width, cameraCanvas.height);
        const result = handLandmarker.detectForVideo(cameraCanvas, now);
        const hands = result.landmarks;
        for (const hand of hands) {
          drawing.drawConnectors(hand, handConnections, { color: "#3f8f8c", lineWidth: 3 });
          drawing.drawLandmarks(hand, { color: "#e87863", radius: 3 });
        }

        if (!hands.length) {
          candidateNumber = null;
          candidateFrames = 0;
          recognizedNumber = null;
          resetThumbMotion();
          feedback.textContent = "I can't see your hand. Keep it inside the camera view.";
          feedback.classList.remove("correct", "try-again");
        } else if (currentNumber !== null) {
          const estimated = recognizeNumber(hands[0]);
          if (estimated === candidateNumber) candidateFrames++;
          else {
            candidateNumber = estimated;
            candidateFrames = estimated === null ? 0 : 1;
          }
          if (candidateFrames >= 3) recognizedNumber = estimated;

          const correct = recognizedNumber === currentNumber;
          if (correct) {
            completeNumber(currentNumber);
            feedback.textContent = `Correct! Number ${currentNumber} recognized.`;
            feedback.classList.add("correct");
            feedback.classList.remove("try-again");
          } else if (recognizedNumber !== null) {
            feedback.textContent = `I see ${recognizedNumber}. Try number ${currentNumber} again.`;
            feedback.classList.add("try-again");
            feedback.classList.remove("correct");
          } else if (estimated !== null) {
            feedback.textContent = `I think this might be ${estimated}. Hold it steady to confirm.`;
            feedback.classList.remove("correct", "try-again");
          } else {
            feedback.textContent = "Show one hand clearly and match the finger instructions.";
            feedback.classList.remove("correct", "try-again");
          }
        }
      }
      rafId = requestAnimationFrame(loop);
    }
