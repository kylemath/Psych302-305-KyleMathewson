const video = document.getElementById("video");
    const canvas = document.getElementById("canvas");
    const wrap = document.getElementById("wrap");
    const ctx = canvas.getContext("2d");
    const toggleBtn = document.getElementById("toggle");
    const placeholder = document.getElementById("placeholder");
    const statusEl = document.getElementById("status");
    const errorEl = document.getElementById("error");
    const hintEl = document.getElementById("hint");
    const signEl = document.getElementById("sign");
    const alphabetPredictionEl = document.getElementById("alphabetPrediction");
    const stepsEl = document.getElementById("steps");
    const debugEl = document.getElementById("debug");
    const alphabetLessonEl = document.getElementById("alphabetLesson");
    const alphabetVideoBox = document.getElementById("alphabetVideoBox");
    const alphabetVideoStatus = document.getElementById("alphabetVideoStatus");
    const alphabetLessonError = document.getElementById("alphabetLessonError");
    const alphabetCompleteEl = document.getElementById("alphabetComplete");
    const startAlphabetButton = document.getElementById("startAlphabet");
    const confirmAlphabetVideoButton = document.getElementById("confirmAlphabetVideo");
    const colorLessonEl = document.getElementById("colorLesson");
    const colorVideoBox = document.getElementById("colorVideoBox");
    const colorVideoStatus = document.getElementById("colorVideoStatus");
    const colorLessonError = document.getElementById("colorLessonError");
    const colorCompleteEl = document.getElementById("colorComplete");
    const startColorPracticeButton = document.getElementById("startColorPractice");
    const confirmColorVideoButton = document.getElementById("confirmColorVideo");

    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

    // ---------- Helpers ----------
    function isExtended(h, tip, joint) {
      return d(h[tip], h[0]) > d(h[joint], h[0]) * 1.1;
    }
    function fingerStates(h) {
      return {
        index: isExtended(h, 8, 6),
        middle: isExtended(h, 12, 10),
        ring: isExtended(h, 16, 14),
        pinky: isExtended(h, 20, 18)
      };
    }
    function extendedCount(h) {
      const s = fingerStates(h);
      return [s.index, s.middle, s.ring, s.pinky].filter(Boolean).length;
    }
    function thumbExtended(h) {
      return d(h[4], h[9]) > d(h[3], h[9]) * 1.15;
    }
    function colorShapeOK(shape, hand) {
      const fingers = fingerStates(hand);
      const count = extendedCount(hand);
      if (shape === "index") return fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky;
      if (shape === "middle") return !fingers.index && fingers.middle && !fingers.ring && !fingers.pinky;
      if (shape === "indexMiddle") return (
        d(hand[8], hand[0]) > d(hand[6], hand[0]) * 0.95 &&
        d(hand[12], hand[0]) > d(hand[10], hand[0]) * 0.95
      );
      if (shape === "y") return thumbExtended(hand) && fingers.pinky &&
        !fingers.index && !fingers.middle && !fingers.ring;
      if (shape === "b") return count >= 4 && !thumbExtended(hand);
      if (shape === "flat") return count >= 4;
      if (shape === "g") return thumbExtended(hand) && fingers.index &&
        !fingers.middle && !fingers.ring && !fingers.pinky;
      if (shape === "p") return fingers.index && fingers.middle &&
        !fingers.ring && !fingers.pinky && hand[9].y > hand[0].y;
      return true;
    }
    function palmFacesChest(hand, handedness) {
      if (!handedness) return false;
      const wrist = hand[0], indexMcp = hand[5], pinkyMcp = hand[17];
      const cross = (indexMcp.x - wrist.x) * (pinkyMcp.y - wrist.y) -
        (indexMcp.y - wrist.y) * (pinkyMcp.x - wrist.x);
      const handScale = Math.max(d(wrist, hand[9]), 0.001);
      const orientation = cross / (handScale * handScale);
      // MediaPipe handedness assumes mirrored input; this camera frame is unmirrored.
      const actualRightHand = handedness === "Left";
      return actualRightHand ? orientation > 0.12 : orientation < -0.12;
    }
    // Head tilt in degrees, from the line between the outer corners of the eyes
    function headTilt(f) {
      return Math.atan2(f[263].y - f[33].y, f[263].x - f[33].x) * 180 / Math.PI;
    }
    function headYaw(f) {
      const eyeWidth = Math.max(d(f[33], f[263]), 0.001);
      const eyeCenterX = (f[33].x + f[263].x) / 2;
      return (f[1].x - eyeCenterX) / eyeWidth;
    }
    // Distance from the closest fingertip (index, middle, ring) to chin / lower lip
    function chinDistance(h, f) {
      const size = d(f[10], f[152]);
      let best = Infinity;
      for (const t of [8, 12, 16]) best = Math.min(best, d(h[t], f[152]), d(h[t], f[17]));
      return best / size;
    }
    function chinWhere(h, f) {
      const size = d(f[10], f[152]);
      const tip = [8, 12, 16].map(t => h[t]).sort((a, b) => d(a, f[152]) - d(b, f[152]))[0];
      if (tip.y > f[152].y + 0.2 * size) return "Raise your hand up to your chin.";
      if (tip.y < f[13].y - 0.1 * size) return "Lower your hand a little: fingertips on your chin.";
      return "Bring your fingertips closer to your chin.";
    }

    // ---------- Sign definitions ----------
    // type "twoStep": get to the start position, then move away
    // type "taps":    1) show a handshape and hold it  2) touch a spot N times
    // ADJUST the numbers based on your tests (look at the debug lines)
    const SIGNS = {
      hello: {
        type: "twoStep",
        label: "Hello",
        videoId: "FVjpLa8GqeM",
        credit: 'Video: "Hello" by Dr. Bill Vicars (Lifeprint.com), YouTube channel Signs, 2017.',
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "Make the sign: put your <b>open, flat palm at your forehead</b>, then <b>move it away, forward</b>, like a little salute."
        ],
        step1: "Open palm at your forehead",
        step2: "Move your hand away, forward",
        minFingers: 4,
        near: 0.55, away: 0.90,
        target: f => f[10],
        distance(h, f) {
          const size = d(f[10], f[152]);
          return Math.min(d(h[12], f[10]), d(h[12], f[21]), d(h[12], f[251])) / size;
        },
        where(h, f) {
          const size = d(f[10], f[152]);
          if (h[12].y > f[10].y + 0.35 * size) return "Raise your hand up to your forehead.";
          return "Bring your hand closer to your forehead or temple.";
        }
      },
      goodbye: {
        type: "fingerWave",
        label: "Goodbye",
        wavesNeeded: 3,
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "Hold one open hand in front of your face or at shoulder level, with your <b>palm facing outward</b> and fingers together.",
          "Bend your fingers down toward your palm, then straighten them again. Repeat this small wave three times.",
          "Camera feedback focuses on the handshape and finger movement; check the palm direction and position yourself."
        ],
        shapeOK(hand) {
          return extendedCount(hand) >= 3 && thumbExtended(hand);
        },
        shapeHint(hand) {
          const count = extendedCount(hand);
          if (count < 3) return `Open your hand with your fingers extended (I count ${count} of 4).`;
          if (!thumbExtended(hand)) return "Keep your thumb extended with your open hand.";
          return "Good open handshape. Bend your fingers toward your palm.";
        }
      },
      "live-spelling": {
        type: "liveSpelling",
        label: "Live fingerspelling",
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "Make an ASL letter with one hand and hold it steady until a letter is recognized.",
          "Pinch your thumb and index finger on your other hand to add the recognized letter to the text. Release the pinch before adding the next letter.",
          "Use <b>Delete last letter</b> or <b>Clear text</b> to edit your spelling."
        ]
      },
      thankyou: {
        type: "twoStep",
        label: "Thank you",
        videoId: "IvRwNLNR4_w",
        credit: 'Video: "THANK-YOU!", YouTube channel Signs, 2020.',
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "Make the sign: tilt your head slightly to one side. Put the <b>fingertips of your flat hand at your chin</b>, palm facing you, then <b>move your hand away, forward</b>.",
          "Keep your face and your whole hand inside the camera view."
        ],
        step1: "Fingertips at your chin",
        step2: "Move your hand away, forward",
        minFingers: 3,
        near: 0.45, away: 0.80,
        target: f => f[152],
        distance: chinDistance,
        where: chinWhere
      },
      water: {
        type: "taps",
        label: "Water",
        videoId: "-SdOfxGhb0A",
        credit: 'Video: "WATER" by Dr. Bill Vicars (Lifeprint.com), YouTube channel Signs, 2017.',
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "First, show the <b>W</b> to the camera (it is the same hand shape as the number 6): hold up your <b>index, middle and ring fingers</b> and fold your <b>pinky down, held by your thumb</b>. Hold it still until the page says <b>W confirmed!</b>",
          "Then touch your <b>chin</b> with the W and <b>tap it twice</b>: touch, move slightly away, touch again.",
          "Keep your face and your whole hand inside the camera view."
        ],
        tapsNeeded: 2,
        shapeFrames: 8,   // frames the W must be held to be confirmed (about 0.25 seconds)
        shapeGrace: 1500, // ms the W can disappear before you have to show it again
        touch: 0.12,      // closer than this = touching the chin
        release: 0.20,    // farther than this = lifted off the chin (must pass this between taps)
        tapWindow: 2000,  // ms allowed between taps
        target: f => f[152],
        distance: chinDistance,
        shapeOK(h) {
          const s = fingerStates(h);
          return s.index && s.middle && s.ring && !s.pinky;
        },
        shapeHint(h) {
          const s = fingerStates(h);
          if (s.pinky) return "Fold your pinky down and hold it with your thumb.";
          const up = [s.index, s.middle, s.ring].filter(Boolean).length;
          return `Straighten your index, middle and ring fingers (I count ${up} of 3).`;
        }
      },
      yes: {
        type: "nod",
        label: "Yes",
        videoId: "0usayvOXzHo",
        credit: 'Video: "YES" by Dr. Bill Vicars (Lifeprint.com), YouTube channel Signs.',
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "Make the <b>S hand</b>: close your fingers into a fist with your thumb over the fingers.",
          "Hold the fist in front of you, then <b>bend it up and down at the wrist</b> twice, as if nodding."
        ],
        motionsNeeded: 2,
        motionSize: 0.10,
        shapeOK(h) {
          return extendedCount(h) <= 1;
        },
        shapeHint(h) {
          const count = extendedCount(h);
          return `Close your fingers into a fist (I count ${count} extended).`;
        }
      },
      no: {
        type: "pinch",
        label: "No",
        videoId: "QJXKaOSyl4o",
        credit: 'Tutorial: "NO" by Dr. Bill Vicars (Lifeprint.com).',
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "Hold your <b>index and middle fingers together</b> near your thumb.",
          "Bring the fingertips toward your thumb, then release; repeat the closing motion twice.",
          "Shake your head gently from side to side once.",
          "Keep your whole hand inside the camera view."
        ],
        pinchesNeeded: 2,
        headShakesNeeded: 1,
        headShakeThreshold: 0.06,
        startOpenThreshold: 1.1,
        closeThreshold: 0.72,
        openThreshold: 0.85,
        gestureTimeout: 7000,
        pinchRatio(h) {
          const handSize = Math.max(d(h[0], h[9]), 0.001);
          const indexMiddleTip = {
            x: (h[8].x + h[12].x) / 2,
            y: (h[8].y + h[12].y) / 2
          };
          return d(h[4], indexMiddleTip) / handSize;
        },
        shapeHint() {
          return "Bring the tips of your index and middle fingers together near your thumb.";
        }
      },
      please: {
        type: "circle",
        label: "Please",
        requiresPose: true,
        videoId: "rnb9FxPO7is",
        credit: 'Video: "PLEASE" by Dr. Bill Vicars (Lifeprint.com), YouTube channel Signs.',
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "Place your <b>flat dominant hand on the center of your chest</b>.",
          "Make <b>two smooth circles</b> with your hand over your chest. The camera accepts either direction because the preview is mirrored."
        ],
        circlesNeeded: 2,
        shapeOK(h) {
          return extendedCount(h) >= 4;
        },
        shapeHint(h) {
          return `Open your hand flat over your chest (I count ${extendedCount(h)} extended fingers).`;
        }
      },
      sorry: {
        type: "circle",
        label: "Sorry",
        requiresPose: true,
        videoId: "siQnKSRRg_c",
        credit: 'Video: "sorry - ASL sign for sorry" by Our Berg Life.',
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "Make an <b>A hand</b>: close your fingers into a fist with the thumb resting beside them.",
          "Place the fist on your chest and make <b>two smooth circles</b>. The camera accepts either direction because the preview is mirrored.",
          "Use a sincere, sorry facial expression."
        ],
        circlesNeeded: 2,
        shapeOK(h) {
          return extendedCount(h) <= 1;
        },
        shapeHint(h) {
          return `Close your fingers into an A hand (I count ${extendedCount(h)} extended fingers).`;
        }
      },
      help: {
        type: "lift",
        label: "Help",
        requiresPose: true,
        videoId: "Euz1g9E-Mrw",
        credit: 'Video: "How to Sign - HELP - Sign Language." by ASL LOVE.',
        instructions: [
          "Click <b>Turn camera on</b> and allow camera access.",
          "Hold one hand open, palm up, near your chest.",
          "Place your loose <b>A or S fist</b> on that palm, then lift both hands together."
        ],
        shapeOK(h) {
          return extendedCount(h) <= 1;
        },
        shapeHint(h) {
          return `Make a loose A or S hand: a fist with ${extendedCount(h)} fingers extended.`;
        }
      }
    };

    const colorSigns = [
      {
        id: "orange", label: "Orange", swatch: "#ef8b32", mode: "squeeze", shape: "any",
        instructions: ["Hold a loose curved hand near your mouth. Open and close it twice, as if squeezing an orange."]
      },
      {
        id: "yellow", label: "Yellow", swatch: "#f2cf45", mode: "wiggle", shape: "y",
        letterStep: "Y", actionPrompt: "turn your wrist side to side",
        instructions: ["First make and hold the ASL Y handshape until it is confirmed. Keep the Y shape and turn your wrist side to side."]
      },
      {
        id: "blue", label: "Blue", swatch: "#3979cf", mode: "wiggle", shape: "b",
        letterStep: "B", actionPrompt: "turn your wrist side to side",
        instructions: ["First make and hold the ASL B handshape (four fingers together, thumb folded) until it is confirmed. Keep the B shape and turn your wrist side to side."]
      },
      {
        id: "green", label: "Green", swatch: "#42915d", mode: "wiggle", shape: "g",
        letterStep: "G", actionPrompt: "move your hand side to side",
        instructions: ["First make and hold the ASL G handshape (index and thumb extended) until it is confirmed. Keep the G shape and move your hand side to side."]
      },
      {
        id: "purple", label: "Purple", swatch: "#8552a6", mode: "wiggle", shape: "p",
        letterStep: "P", actionPrompt: "move your downward-pointing hand slightly side to side",
        instructions: ["First make and hold the ASL P handshape, pointing downward, until it is confirmed. Keep the P shape and move it slightly side to side."]
      },
      {
        id: "pink", label: "Pink", swatch: "#e89bb7", mode: "chinSwipe", shape: "indexMiddle",
        instructions: ["Extend your index and middle fingers; they can be slightly bent, and the other fingers do not need to be perfectly folded. Place your middle fingertip near your chin, then slide it down."]
      },
      {
        id: "white", label: "White", swatch: "#ffffff", mode: "chestPull", shape: "flat",
        instructions: ["Place your open hand on your upper chest with your palm facing your chest (the back of your hand faces the camera). Move it away while bringing your fingertips together."]
      },
      {
        id: "grey", label: "Grey / Gray", swatch: "#92999b", mode: "interlace", shape: "flat",
        instructions: ["Hold both open hands in front of you, palms facing. Move them alternately forward and back, passing the fingers between one another."]
      },
      {
        id: "brown", label: "Brown", swatch: "#80543e", mode: "cheekSwipe", shape: "b",
        letterStep: "B", actionPrompt: "place the side of your index finger by your cheek and slide the hand down",
        instructions: ["First make and hold the ASL B handshape (four fingers together, thumb folded) until it is confirmed. Then place the side of your index finger by your cheek and slide the hand down."]
      },
      {
        id: "black", label: "Black", swatch: "#202020", mode: "traceLine", shape: "index",
        instructions: ["Extend your index finger, raise your elbow out to the side, then swipe the fingertip once across your brow from point 1 to point 2."]
      },
      {
        id: "red", label: "Red", swatch: "#d74444", mode: "lipSwipe", shape: "index",
        instructions: ["Extend your index finger, touch point 1 at your lower lip, then slide straight down the guide to point 2."]
      }
    ];
    const COLOR_VIDEO_ID = "2nu6BFA_F0U";
    const COLOR_PROGRESS_KEY = "love-in-sign-colors-lesson";
    for (const color of colorSigns) {
      SIGNS[color.id] = {
        type: "color",
        label: color.label,
        color: color,
        requiresPose: color.mode === "chestPull",
        instructions: [
          "Camera feedback is experimental and checks a simplified handshape/movement estimate.",
          ...color.instructions,
          "Keep your face and hands in view, and use the color reference image to guide the movement."
        ],
        shapeOK: hand => colorShapeOK(color.shape, hand)
      };
    }

    function updateColorGesture(sign, hand, hands, face, chest, handedness) {
      const { color } = sign;
      const faceSize = frameDistance(face[10], face[152]);
      const faceWidth = frameDistance(face[234], face[454]);
      const point = landmark => ({
        x: landmark.x * canvas.width,
        y: landmark.y * canvas.height
      });
      const pixelDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const handCenter = point(hand[9]);
      const fingers = extendedCount(hand);
      const shapeOK = colorShapeOK(color.shape, hand);

      if (color.letterStep) {
        if (!shapeOK) {
          colorShapeFrames = 0;
          colorShapeReady = false;
          colorStartPoint = null;
          colorLastPosition = null;
          colorDirection = 0;
          const descriptions = {
            Y: "Y: extend your thumb and pinky",
            B: "B: hold four fingers together and fold your thumb",
            G: "G: extend your index and thumb",
            P: "P: point the index-and-middle handshape down"
          };
          return { hint: `First make the ${descriptions[color.letterStep]} handshape.` };
        }
        if (!colorShapeReady) {
          colorShapeFrames++;
          if (colorShapeFrames < 5) {
            return { hint: `Hold the ${color.letterStep} handshape still: ${colorShapeFrames}/5.` };
          }
          colorShapeReady = true;
          colorLastPosition = null;
          colorDirection = 0;
          colorStartPoint = null;
          return { hint: `${color.letterStep} confirmed. Now ${color.actionPrompt}.` };
        }
      }

      if (color.mode === "wiggle") {
        if (!shapeOK) {
          colorLastPosition = null;
          colorDirection = 0;
          return {
            hint: color.shape === "y" ? "Make a Y: extend your thumb and pinky."
              : color.shape === "b" ? "Make a B: hold four fingers together and fold your thumb."
                : color.shape === "g" ? "Make a G: extend your index and thumb."
                  : "Make a downward-pointing P handshape."
          };
        }
        const position = handCenter.x;
        if (colorLastPosition === null) {
          colorLastPosition = position;
          return { hint: "Good handshape. Turn or move your wrist side to side." };
        }
        const delta = position - colorLastPosition;
        if (Math.abs(delta) >= faceWidth * 0.08) {
          const direction = Math.sign(delta);
          if (colorDirection && direction !== colorDirection) colorRepetitions++;
          colorDirection = direction;
          colorLastPosition = position;
        }
        const needed = color.repetitions || 3;
        return colorRepetitions >= needed
          ? { done: true }
          : { hint: `Side-to-side movement: ${colorRepetitions}/${needed}.` };
      }

      if (color.mode === "traceLine") {
        if (!shapeOK) {
          colorTraceStarted = false;
          colorTraceTrail = [];
          colorTraceProgress = 0;
          return { hint: "Extend only your index finger." };
        }
        const [start, end] = blackGuidePoints(face);
        const tip = point(hand[8]);
        const radius = faceWidth * 0.13;
        if (!colorTraceStarted) {
          if (pixelDistance(tip, start) <= radius) {
            colorTraceStarted = true;
            colorTraceTrail = [tip];
            colorTraceProgress = 0;
            return { hint: "Point 1 reached. Trace the line to point 2." };
          }
          return { hint: "Place your index fingertip on point 1." };
        }
        colorTraceTrail.push(tip);
        if (colorTraceTrail.length > 100) colorTraceTrail.shift();
        const dx = end.x - start.x, dy = end.y - start.y;
        const lengthSquared = dx * dx + dy * dy;
        const progress = ((tip.x - start.x) * dx + (tip.y - start.y) * dy) / lengthSquared;
        const crossTrack = Math.abs(dx * (tip.y - start.y) - dy * (tip.x - start.x)) /
          Math.sqrt(lengthSquared);
        if (crossTrack <= radius) colorTraceProgress = Math.max(colorTraceProgress, progress);
        if (pixelDistance(tip, end) <= radius && colorTraceProgress >= 0.7) return { done: true };
        return { hint: "Keep your index fingertip on the guide and trace from point 1 to point 2." };
      }

      if (color.mode === "lipSwipe" || color.mode === "chinSwipe" || color.mode === "cheekSwipe") {
        if (!shapeOK) {
          colorStartPoint = null;
          return {
            hint: color.shape === "indexMiddle"
              ? "Extend your index and middle fingers; fold your ring and pinky."
              : color.shape === "middle"
                ? "Extend only your middle finger and fold the others."
              : color.mode === "cheekSwipe"
                ? "Make a flat B handshape with four fingers together."
                : "Extend only your index finger."
          };
        }

        const tip = point(color.mode === "chinSwipe" ||
          color.mode === "lipSwipe" && color.shape === "middle" ? 12 : 8);
        let atStart = false;
        let displacement = 0;
        let horizontalDrift = 0;
        if (color.mode === "lipSwipe" || color.mode === "chinSwipe") {
          const target = point(color.mode === "chinSwipe" ? face[152] : face[14]);
          const isPink = color.mode === "chinSwipe";
          atStart = pixelDistance(tip, target) < faceSize * (isPink ? 0.24 : 0.14) &&
            Math.abs(tip.x - target.x) < faceWidth * (isPink ? 0.22 : 0.12);
          displacement = colorStartPoint ? tip.y - colorStartPoint.y : 0;
          horizontalDrift = colorStartPoint ? Math.abs(tip.x - colorStartPoint.x) : 0;
        } else {
          const cheeks = [point(face[234]), point(face[454])];
          atStart = cheeks.some(cheek => pixelDistance(handCenter, cheek) < faceSize * 0.38);
          displacement = colorStartPoint ? handCenter.y - colorStartPoint.y : 0;
          horizontalDrift = colorStartPoint ? Math.abs(handCenter.x - colorStartPoint.x) : 0;
        }

        if (!colorStartPoint && atStart) {
          colorStartPoint = color.mode === "cheekSwipe" ? handCenter : tip;
          colorTraceTrail = [colorStartPoint];
        }
        if (colorStartPoint) {
          colorTraceTrail.push(color.mode === "cheekSwipe" ? handCenter : tip);
          if (colorTraceTrail.length > 100) colorTraceTrail.shift();
        }
        const threshold = faceSize * (color.mode === "chinSwipe" ? 0.06 : 0.10);
        const maxDrift = faceWidth * (color.mode === "chinSwipe" ? 0.25 :
          color.mode === "cheekSwipe" ? 0.2 : 0.16);
        if (colorStartPoint && displacement >= threshold && horizontalDrift <= maxDrift) {
          colorRepetitions++;
          colorStartPoint = null;
          colorTraceTrail = [];
          const needed = color.repetitions || 1;
          if (colorRepetitions >= needed) return { done: true };
          return { hint: `Movement: ${colorRepetitions}/${needed}. Return to your lips and repeat.` };
        }
        if (colorStartPoint && displacement >= threshold && horizontalDrift > maxDrift) {
          return { hint: "Keep the fingertip centered as you move straight down." };
        }
        return { hint: colorStartPoint
          ? color.mode === "cheekSwipe"
            ? "Slide the B hand down along your cheek."
            : color.mode === "chinSwipe"
              ? "Move your middle fingertip downward from your chin."
              : "Move your fingertip downward from your lower lip."
          : color.mode === "cheekSwipe"
            ? "Place the side of your B hand against your cheek."
            : color.mode === "chinSwipe"
              ? "Place your middle fingertip on your chin."
              : "Touch your lower lip with your fingertip." };
      }

      if (color.mode === "squeeze") {
        const nearMouth = pixelDistance(handCenter, point(face[13])) < faceSize * 0.9;
        const pinchRatio = d(hand[4], hand[8]) / Math.max(d(hand[0], hand[9]), 0.001);
        if (!nearMouth) return { hint: "Bring your curved hand near your mouth." };
        if (pinchRatio > 0.48) colorSqueezeOpen = true;
        else if (pinchRatio < 0.32 && colorSqueezeOpen) {
          colorRepetitions++;
          colorSqueezeOpen = false;
        }
        return colorRepetitions >= 2
          ? { done: true }
          : { hint: `Open and squeeze your hand twice: ${colorRepetitions}/2.` };
      }

      if (color.mode === "chestPull") {
        if (!chest) return { hint: "Keep both shoulders visible so the camera can find your chest." };
        const chestPoint = point(chest.point);
        const atChest = pixelDistance(handCenter, chestPoint) < chest.scale * 0.7;
        const palmIsFacingChest = palmFacesChest(hand, handedness);
        if (!colorStartPoint && shapeOK && atChest && palmIsFacingChest) colorStartPoint = handCenter;
        if (!colorStartPoint && !shapeOK) return { hint: "Start with your open hand on your upper chest." };
        if (!colorStartPoint && atChest && !palmIsFacingChest) {
          return { hint: "Turn your palm toward your chest; the back of your hand should face the camera." };
        }
        if (!colorStartPoint) return { hint: "Place your open hand on the yellow chest marker." };
        if (pixelDistance(handCenter, colorStartPoint) > chest.scale * 0.18 && fingers <= 2) {
          return { done: true };
        }
        return { hint: "Move your hand away from your chest while bringing your fingers together." };
      }

      if (color.mode === "interlace") {
        const openHands = hands.filter(candidate => extendedCount(candidate) >= 3);
        if (openHands.length < 2) {
          colorLastPosition = null;
          colorDirection = 0;
          return { hint: "Show both hands open, palms facing each other." };
        }
        const relativeX = (openHands[0][9].x - openHands[1][9].x) * canvas.width;
        if (colorLastPosition === null) colorLastPosition = relativeX;
        const delta = relativeX - colorLastPosition;
        if (Math.abs(delta) >= faceWidth * 0.12) {
          const direction = Math.sign(delta);
          if (colorDirection && direction !== colorDirection) colorRepetitions++;
          colorDirection = direction;
          colorLastPosition = relativeX;
        }
        return colorRepetitions >= 3
          ? { done: true }
          : { hint: `Move both hands alternately past each other: ${colorRepetitions}/3.` };
      }

      return { hint: "Check the color reference image and try the movement again." };
    }

    const ALPHABET_REFERENCE_URL = "https://www.lifeprint.com/asl101/fingerspelling/fingerspelling.htm";
    for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
      const id = "letter-" + letter.toLowerCase();
      const movingLetter = letter === "J" || letter === "Z";
      SIGNS[id] = {
        type: "letter",
        label: "Letter " + letter,
        letter,
        referenceUrl: ALPHABET_REFERENCE_URL,
        instructions: [
          `Practice the ASL manual letter <b>${letter}</b> using the Lifeprint chart.`,
          letter === "T"
            ? "For T, tuck your thumb tip between your index and middle fingers. For A, the thumb rests along the side of the fist; for S, it crosses the closed fingers."
            : letter === "U"
              ? "For U, hold your index and middle fingers straight and together. Fold the ring and pinky fingers under your thumb; unlike V, keep the two raised fingers touching."
              : letter === "Z"
                ? "Keep your index finger extended and the other fingers curled. Touch the four camera dots in order: top-left, top-right, bottom-left, bottom-right."
            : movingLetter
                ? `This letter uses movement: trace the shape of <b>${letter}</b> with your pinky.`
                : "Hold the handshape steady in front of the camera.",
          "Camera recognition is experimental. J and Z involve movement and may be harder to identify."
        ]
      };
    }

    const NEAR_FRAMES = 4;     // twoStep: consecutive frames at the start position
    const MAX_WAIT_MS = 3000;  // twoStep: max time between start position and moving away
    const SHOW_MS = 2500;      // how long to show "detected"
    const POSE_FRAME_INTERVAL = 3;

    function frameDistance(a, b) {
      return Math.hypot((a.x - b.x) * canvas.width, (a.y - b.y) * canvas.height);
    }

    function blackGuidePoints(face) {
      const faceWidth = frameDistance(face[234], face[454]);
      const foreheadX = face[10].x * canvas.width;
      const foreheadY = (face[105].y + face[334].y) * canvas.height / 2;
      return [
        { x: foreheadX + faceWidth * 0.26, y: foreheadY },
        { x: foreheadX - faceWidth * 0.26, y: foreheadY }
      ];
    }

    function chestAnchor(pose, frameWidth, frameHeight) {
      if (!pose || pose.length <= 12) return null;
      const left = pose[11], right = pose[12];
      if ((left.visibility ?? 1) < 0.35 || (right.visibility ?? 1) < 0.35) return null;
      const shoulderWidth = Math.abs(right.x - left.x) * frameWidth;
      if (shoulderWidth < 18) return null;
      const shoulders = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
      return {
        point: { x: shoulders.x, y: shoulders.y + shoulderWidth * 0.55 / frameHeight },
        scale: shoulderWidth
      };
    }

    function selectSignHand(hands, sign) {
      if (!hands.length) return null;
      if (sign.type === "pinch") {
        return hands.find(hand => sign.pinchRatio(hand) <= sign.startOpenThreshold) || hands[0];
      }
      const matches = hand => sign.shapeOK
        ? sign.shapeOK(hand)
        : sign.minFingers === undefined || extendedCount(hand) >= sign.minFingers;
      return hands.find(matches) || hands[0];
    }
    function thumbIndexPinchRatio(hand) {
      return d(hand[4], hand[8]) / Math.max(d(hand[0], hand[9]), 0.001);
    }

    let current = null;
    let stream = null, running = false, rafId = null;
    let mp = null, drawing = null, faceLandmarker = null, handLandmarker = null, poseLandmarker = null;
    let poseModelPromise = null;
    let alphabetModel = null, alphabetModelPromise = null;
    let predictionCandidate = "", predictionCandidateFrames = 0;
    let predictedLetter = "", predictedConfidence = 0;
    let liveSpellText = "";
    let livePinchLatched = false;
    let livePinchControlIdentity = "";
    let liveSignerIdentity = "";
    const livePinchStates = new Map();
    const liveLetterStates = new Map();
    let zTrace = null;
    let alphabetVideoCompleted = false;
    let alphabetPracticeStarted = false;
    let colorVideoCompleted = false;
    let colorPracticeStarted = false;
    let youtubeApiPromise = null, alphabetVideoPlayer = null;
    let colorVideoPlayer = null;
    const completedLetters = new Set();
    const completedColors = new Set();
    const alphabetLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const Z_GUIDE_POINTS = [
      { x: 0.32, y: 0.35 },
      { x: 0.68, y: 0.35 },
      { x: 0.32, y: 0.65 },
      { x: 0.68, y: 0.65 }
    ];

    // phase: twoStep -> idle, atStart, done      taps -> idle (waiting for shape), shapeReady, done
    let phase = "idle";
    let nearCount = 0, t0 = 0, doneUntil = 0, lastSeen = 0;
    let shapeCount = 0, lastShapeSeen = 0;
    let taps = 0, tapState = "away", lastTap = 0;
    let motionCount = 0, motionPosition = 0, motionDirection = 0;
    let pinchCount = 0, pinchState = "waiting", pinchStartedAt = 0;
    let headShakeCount = 0, headShakePosition = 0, headShakeDirection = 0;
    let circleCount = 0, circleAngle = 0, circleLastAngle = null;
    let helpStartY = 0, frameCount = 0, cachedPose = null;
    let fingerWaveCount = 0, fingerWaveState = "open";
    let colorStartPoint = null, colorLastPosition = null, colorDirection = 0;
    let colorRepetitions = 0, colorSqueezeOpen = false;
    let colorTraceStarted = false, colorTraceProgress = 0, colorTraceTrail = [];
    let colorShapeFrames = 0, colorShapeReady = false;
    let flashMsg = "", flashUntil = 0;

    function resetSign() {
      phase = "idle"; nearCount = 0; shapeCount = 0; taps = 0; tapState = "away";
      motionCount = 0; motionPosition = 0; motionDirection = 0;
      pinchCount = 0; pinchState = "waiting"; pinchStartedAt = 0;
      headShakeCount = 0; headShakePosition = 0; headShakeDirection = 0;
      circleCount = 0; circleAngle = 0; circleLastAngle = null;
      helpStartY = 0;
      fingerWaveCount = 0; fingerWaveState = "open";
      colorStartPoint = null; colorLastPosition = null; colorDirection = 0;
      colorRepetitions = 0; colorSqueezeOpen = false;
      colorTraceStarted = false; colorTraceProgress = 0; colorTraceTrail = [];
      colorShapeFrames = 0; colorShapeReady = false;
      predictionCandidate = ""; predictionCandidateFrames = 0;
      predictedLetter = ""; predictedConfidence = 0;
      livePinchLatched = false;
      livePinchControlIdentity = "";
      liveSignerIdentity = "";
      livePinchStates.clear();
      liveLetterStates.clear();
      zTrace = null;
      alphabetPredictionEl.textContent = "";
      alphabetPredictionEl.classList.remove("correct", "try-again");
    }
    function flash(msg, now) { flashMsg = msg; flashUntil = now + 2500; }

    function showError(step, e) {
      console.error(e);
      errorEl.textContent = "Error while " + step + ": " +
        (e && e.name ? e.name + " - " : "") + (e && e.message ? e.message : e);
    }

    function loadAlphabetProgress() {
      try {
        const saved = localStorage.getItem("love-in-sign-alphabet-lesson");
        if (!saved) return;
        const progress = JSON.parse(saved);
        if (typeof progress.videoCompleted !== "boolean" ||
            !Array.isArray(progress.completedLetters) ||
            progress.completedLetters.length > alphabetLetters.length ||
            progress.completedLetters.some((letter, index) => letter !== alphabetLetters[index]) ||
            (!progress.videoCompleted && progress.completedLetters.length > 0)) {
          throw new Error("Saved alphabet progress has an invalid format.");
        }
        alphabetVideoCompleted = progress.videoCompleted;
        for (const letter of progress.completedLetters) completedLetters.add(letter);
      } catch (e) {
        console.error(e);
        alphabetLessonError.textContent =
          "Saved alphabet progress couldn't be read. You can start the lesson again.";
      }
    }

    function saveAlphabetProgress() {
      const progress = {
        videoCompleted: alphabetVideoCompleted,
        completedLetters: [...alphabetLetters].filter(letter => completedLetters.has(letter))
      };
      try {
        localStorage.setItem("love-in-sign-alphabet-lesson", JSON.stringify(progress));
      } catch (e) {
        showError("saving alphabet progress", e);
        alphabetLessonError.textContent =
          "Progress couldn't be saved and may not be here next time.";
      }
    }

    function loadColorProgress() {
      try {
        const saved = localStorage.getItem(COLOR_PROGRESS_KEY);
        if (!saved) return;
        const progress = JSON.parse(saved);
        const validColors = new Set(colorSigns.map(color => color.id));
        if (typeof progress.videoCompleted !== "boolean" ||
            !Array.isArray(progress.completedColors) ||
            progress.completedColors.length > colorSigns.length ||
            new Set(progress.completedColors).size !== progress.completedColors.length ||
            progress.completedColors.some(id => !validColors.has(id)) ||
            (!progress.videoCompleted && progress.completedColors.length > 0)) {
          throw new Error("Saved color progress has an invalid format.");
        }
        colorVideoCompleted = progress.videoCompleted;
        for (const id of progress.completedColors) completedColors.add(id);
      } catch (caught) {
        console.error(caught);
        colorLessonError.textContent =
          "Saved color progress couldn't be read. You can start the lesson again.";
      }
    }

    function saveColorProgress() {
      try {
        localStorage.setItem(COLOR_PROGRESS_KEY, JSON.stringify({
          videoCompleted: colorVideoCompleted,
          completedColors: colorSigns
            .filter(color => completedColors.has(color.id))
            .map(color => color.id)
        }));
      } catch (caught) {
        console.error(caught);
        colorLessonError.textContent =
          "Progress couldn't be saved and may not be here next time.";
      }
    }

    function getNextColor() {
      return colorSigns.find(color => !completedColors.has(color.id)) ?? null;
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
            } catch (e) {
              reject(e);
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

    function markAlphabetVideoComplete() {
      if (alphabetVideoCompleted) return;
      alphabetVideoCompleted = true;
      saveAlphabetProgress();
      alphabetVideoStatus.textContent = "Lesson complete! Start the guided alphabet practice when you're ready.";
      startAlphabetButton.disabled = false;
      startAlphabetButton.textContent = "Start ordered practice at A";
      confirmAlphabetVideoButton.style.display = "none";
    }

    function showAlphabetVideoError(error) {
      console.error(error);
      alphabetVideoStatus.textContent = "The embedded video couldn't confirm when it ends.";
      alphabetLessonError.textContent =
        "Open the lesson on YouTube and, after watching it, confirm below to continue.";
      confirmAlphabetVideoButton.style.display = "inline-block";
    }

    async function initializeAlphabetVideo() {
      if (alphabetVideoPlayer || alphabetVideoCompleted) return;
      alphabetVideoStatus.textContent = "Loading the alphabet lesson video...";
      try {
        const YT = await loadYouTubeAPI();
        alphabetVideoPlayer = new YT.Player("alphabetVideoPlayer", {
          width: "100%",
          height: "100%",
          videoId: "tkMg8g8vVUo",
          playerVars: { enablejsapi: 1, playsinline: 1, rel: 0, origin: location.origin },
          events: {
            onReady: () => {
              alphabetVideoStatus.textContent = "Watch the complete video to unlock A–Z practice.";
            },
            onStateChange: event => {
              if (event.data === YT.PlayerState.ENDED) markAlphabetVideoComplete();
            },
            onError: event => showAlphabetVideoError(new Error("YouTube player error " + event.data))
          }
        });
      } catch (e) {
        youtubeApiPromise = null;
        showAlphabetVideoError(e);
      }
    }

    function markColorVideoComplete() {
      if (colorVideoCompleted) return;
      colorVideoCompleted = true;
      saveColorProgress();
      colorVideoStatus.textContent = "Lesson complete! Start the guided color practice when you're ready.";
      startColorPracticeButton.disabled = false;
      const nextColor = getNextColor();
      startColorPracticeButton.textContent = nextColor
        ? completedColors.size
          ? `Continue with ${nextColor.label}`
          : `Start ordered practice at ${nextColor.label}`
        : "Choose any color to review";
      confirmColorVideoButton.style.display = "none";
    }

    function showColorVideoError(caught) {
      console.error(caught);
      colorVideoStatus.textContent = "The embedded video couldn't confirm when it ends.";
      colorLessonError.textContent =
        "Open the lesson on YouTube and, after watching it, confirm below to continue.";
      confirmColorVideoButton.style.display = "inline-block";
    }

    async function initializeColorVideo() {
      if (colorVideoPlayer || colorVideoCompleted) return;
      colorVideoStatus.textContent = "Loading the ASL colors lesson video...";
      try {
        const YT = await loadYouTubeAPI();
        colorVideoPlayer = new YT.Player("colorVideoPlayer", {
          width: "100%",
          height: "100%",
          videoId: COLOR_VIDEO_ID,
          playerVars: { enablejsapi: 1, playsinline: 1, rel: 0, origin: location.origin },
          events: {
            onReady: () => {
              colorVideoStatus.textContent = "Watch the complete video to unlock color practice.";
            },
            onStateChange: event => {
              if (event.data === YT.PlayerState.ENDED) markColorVideoComplete();
            },
            onError: event => showColorVideoError(new Error("YouTube player error " + event.data))
          }
        });
      } catch (caught) {
        youtubeApiPromise = null;
        showColorVideoError(caught);
      }
    }

    loadAlphabetProgress();
    loadColorProgress();

    // ---------- Choose a sign ----------
    const tabs = {
      hello: document.getElementById("tab-hello"),
      goodbye: document.getElementById("tab-goodbye"),
      thankyou: document.getElementById("tab-thankyou"),
      water: document.getElementById("tab-water"),
      yes: document.getElementById("tab-yes"),
      no: document.getElementById("tab-no"),
      please: document.getElementById("tab-please"),
      sorry: document.getElementById("tab-sorry"),
      help: document.getElementById("tab-help")
    };
    const alphabetGrid = document.getElementById("alphabetGrid");
    const colorGrid = document.getElementById("colorGrid");
    const startLiveSpellingButton = document.getElementById("startLiveSpelling");
    const liveSpellPanel = document.getElementById("liveSpellPanel");
    const liveSpellPreview = document.getElementById("liveSpellPreview");
    const liveSpellTextEl = document.getElementById("liveSpellText");
    const liveSpellOverlay = document.getElementById("liveSpellOverlay");
    const liveSpellPhotoGuide = document.getElementById("liveSpellPhotoGuide");
    const liveSpellReferenceImage = document.getElementById("liveSpellReferenceImage");
    const liveSpellReferencePrompt = document.getElementById("liveSpellReferencePrompt");
    const liveSpellReferenceGrid = document.getElementById("liveSpellReferenceGrid");
    const liveSpellStatus = document.getElementById("liveSpellStatus");
    const liveSpellBackspace = document.getElementById("liveSpellBackspace");
    const liveSpellClear = document.getElementById("liveSpellClear");
    const signTabs = document.getElementById("signTabs");
    const backToAlphabet = document.getElementById("backToAlphabet");
    const backToColors = document.getElementById("backToColors");
    const letterNavigator = document.getElementById("letterNavigator");
    const previousLetter = document.getElementById("previousLetter");
    const nextLetter = document.getElementById("nextLetter");
    const letterProgress = document.getElementById("letterProgress");
    const colorNavigator = document.getElementById("colorNavigator");
    const previousColor = document.getElementById("previousColor");
    const nextColor = document.getElementById("nextColor");
    const colorProgress = document.getElementById("colorProgress");
    function renderLiveSpellText() {
      liveSpellTextEl.textContent = liveSpellText;
      liveSpellOverlay.replaceChildren(...Array.from(liveSpellText, letter => {
        const chip = document.createElement("span");
        chip.className = "live-letter-chip";
        chip.textContent = letter;
        return chip;
      }));
      liveSpellOverlay.style.display = liveSpellText && liveSpellPanel.style.display !== "none"
        ? "flex"
        : "none";
      liveSpellBackspace.disabled = liveSpellText.length === 0;
      liveSpellClear.disabled = liveSpellText.length === 0;
    }
    renderLiveSpellText();

    for (const letter of alphabetLetters) {
      const tile = document.createElement("button");
      tile.className = "live-spell-reference-tile";
      tile.type = "button";
      tile.setAttribute("aria-label", `Preview ASL letter ${letter}`);
      tile.setAttribute("aria-pressed", "false");

      const image = document.createElement("img");
      image.src = `assets/fingerspelling/${letter}.webp`;
      image.alt = "";
      image.loading = "lazy";
      image.onerror = () => {
        const fallback = document.createElement("span");
        fallback.textContent = letter;
        image.replaceWith(fallback);
      };

      const label = document.createElement("strong");
      label.textContent = letter;
      tile.append(image, label);
      tile.addEventListener("click", () => {
        liveSpellReferenceImage.src = `assets/fingerspelling/${letter}.webp`;
        liveSpellReferenceImage.alt = `ASL handshape for letter ${letter}`;
        liveSpellReferenceImage.hidden = false;
        liveSpellReferencePrompt.hidden = true;
        for (const referenceTile of liveSpellReferenceGrid.querySelectorAll("button")) {
          referenceTile.setAttribute("aria-pressed", String(referenceTile === tile));
        }
      });
      liveSpellReferenceGrid.append(tile);
    }

    for (const color of colorSigns) {
      colorGrid.insertAdjacentHTML("beforeend",
        `<button type="button" data-sign="${color.id}"><span class="color-swatch" style="background:${color.swatch}"></span>${color.label}</button>`);
      tabs[color.id] = colorGrid.querySelector(`[data-sign="${color.id}"]`);
    }
    for (const letter of alphabetLetters) {
      const id = "letter-" + letter.toLowerCase();
      alphabetGrid.insertAdjacentHTML("beforeend", `<button type="button" data-sign="${id}">${letter}</button>`);
      tabs[id] = alphabetGrid.querySelector(`[data-sign="${id}"]`);
    }

    function showAlphabet() {
      if (running) stopCamera();
      current = null;
      alphabetPracticeStarted = false;
      signTabs.style.display = "none";
      alphabetGrid.style.display = "none";
      colorGrid.style.display = "none";
      colorLessonEl.style.display = "none";
      colorCompleteEl.style.display = "none";
      liveSpellPanel.style.display = "none";
      liveSpellOverlay.style.display = "none";
      liveSpellPhotoGuide.style.display = "none";
      backToAlphabet.style.display = "none";
      backToColors.style.display = "none";
      updateLetterNavigator();
      colorNavigator.style.display = "none";
      document.getElementById("panel").style.display = "none";
      const choose = document.getElementById("choose");
      const allComplete = completedLetters.size === alphabetLetters.length;
      alphabetCompleteEl.style.display = allComplete ? "block" : "none";
      updateAlphabetAccess();

      if (allComplete) {
        alphabetLessonEl.style.display = "none";
        alphabetGrid.style.display = "grid";
        choose.textContent = "Choose any letter to practice.";
        choose.style.display = "block";
        return;
      }

      alphabetLessonEl.style.display = "block";
      alphabetGrid.style.display = "none";
      choose.style.display = "none";
      if (alphabetVideoCompleted) {
        alphabetVideoBox.style.display = "none";
        alphabetVideoStatus.textContent = "Lesson complete. Your ordered practice is saved.";
        const nextLetter = alphabetLetters[completedLetters.size] || "A";
        startAlphabetButton.disabled = false;
        startAlphabetButton.textContent = completedLetters.size
          ? `Continue with ${nextLetter}`
          : "Start ordered practice at A";
        confirmAlphabetVideoButton.style.display = "none";
      } else {
        alphabetVideoBox.style.display = "block";
        alphabetVideoStatus.textContent = "Watch the complete video to unlock A–Z practice.";
        startAlphabetButton.disabled = true;
        startAlphabetButton.textContent = "Finish the video to unlock practice";
        initializeAlphabetVideo();
      }
    }

    function showColors() {
      if (running) stopCamera();
      current = null;
      colorPracticeStarted = false;
      signTabs.style.display = "none";
      alphabetGrid.style.display = "none";
      colorGrid.style.display = "none";
      liveSpellPanel.style.display = "none";
      liveSpellOverlay.style.display = "none";
      liveSpellPhotoGuide.style.display = "none";
      backToAlphabet.style.display = "none";
      backToColors.style.display = "none";
      alphabetLessonEl.style.display = "none";
      alphabetCompleteEl.style.display = "none";
      letterNavigator.style.display = "none";
      colorNavigator.style.display = "none";
      document.getElementById("panel").style.display = "none";
      const choose = document.getElementById("choose");
      const allComplete = completedColors.size === colorSigns.length;
      colorCompleteEl.style.display = allComplete ? "block" : "none";
      colorLessonEl.style.display = allComplete ? "none" : "block";
      if (allComplete) {
        colorGrid.style.display = "grid";
        choose.textContent = "Choose any color to practice.";
        choose.style.display = "block";
        updateColorAccess();
        history.replaceState(null, "", "#colors");
        return;
      }

      choose.style.display = "none";
      if (colorVideoCompleted) {
        colorVideoBox.style.display = "none";
        colorVideoStatus.textContent = "Lesson complete. Your ordered color practice is saved.";
        startColorPracticeButton.disabled = false;
        const nextColor = getNextColor();
        startColorPracticeButton.textContent = nextColor
          ? completedColors.size
            ? `Continue with ${nextColor.label}`
            : `Start ordered practice at ${nextColor.label}`
          : "Choose any color to review";
        confirmColorVideoButton.style.display = "none";
      } else {
        colorVideoBox.style.display = "block";
        colorVideoStatus.textContent = "Watch the complete video to unlock colors 1–11.";
        startColorPracticeButton.disabled = true;
        startColorPracticeButton.textContent = "Finish the video to unlock practice";
        initializeColorVideo();
      }
      updateColorAccess();
      history.replaceState(null, "", "#colors");
    }

    function selectSign(id) {
      const selectedSign = SIGNS[id];
      if (!selectedSign) return;
      if (selectedSign.type === "letter" && !canOpenLetter(selectedSign.letter)) return;
      if (selectedSign.type === "color" && !canOpenColor(id)) return;
      current = selectedSign;
      if (running && current.requiresPose && !poseLandmarker) {
        statusEl.textContent = "Loading body landmarks for this sign...";
        loadModels().catch(error => showError("loading body landmarks", error));
      }
      const isLetter = current.type === "letter";
      const isColor = current.type === "color";
      const isLiveSpelling = current.type === "liveSpelling";
      colorLessonEl.style.display = "none";
      signTabs.style.display = isLetter || isColor || isLiveSpelling ? "none" : "flex";
      alphabetGrid.style.display = isLetter ? "grid" : "none";
      colorGrid.style.display = isColor ? "grid" : "none";
      liveSpellPanel.style.display = isLiveSpelling ? "block" : "none";
      renderLiveSpellText();
      liveSpellPhotoGuide.style.display = isLiveSpelling ? "block" : "none";
      backToAlphabet.style.display = isLetter || isLiveSpelling ? "block" : "none";
      backToColors.style.display = isColor ? "block" : "none";
      if (isLiveSpelling) {
        alphabetLessonEl.style.display = "none";
        alphabetCompleteEl.style.display = "none";
      }
      updateLetterNavigator();
      updateAlphabetAccess();
      updateColorNavigator();
      updateColorAccess();
      document.getElementById("choose").style.display = "none";
      document.getElementById("panel").style.display = "block";
      for (const key in tabs) tabs[key].classList.toggle("active", key === id);

      const tutorial = document.getElementById("tutorial");
      const tutorialSection = document.getElementById("tutorialSection");
      const alphabetReference = document.getElementById("alphabetReference");
      const colorReference = document.getElementById("colorReference");
      const goodbyeReference = document.getElementById("goodbyeReference");
      goodbyeReference.style.display = id === "goodbye" ? "block" : "none";
      if (isColor) {
        tutorial.src = "";
        tutorialSection.style.display = "none";
        alphabetReference.style.display = "none";
        colorReference.style.display = "block";
        history.replaceState(null, "", "#" + id);
      } else if (current.videoId) {
        tutorialSection.style.display = "block";
        alphabetReference.style.display = "none";
        colorReference.style.display = "none";
        tutorial.src = "https://www.youtube-nocookie.com/embed/" + current.videoId;
        document.getElementById("credit").innerHTML = current.credit + ' ' +
          '<a href="https://www.youtube.com/watch?v=' + current.videoId + '" target="_blank" rel="noopener">' +
          'Video not showing? Open it on YouTube</a>';
        if (isColor) history.replaceState(null, "", "#" + id);
      } else if (current.referenceUrl) {
        tutorial.src = "";
        tutorialSection.style.display = "none";
        alphabetReference.style.display = "block";
        colorReference.style.display = "none";
        document.getElementById("alphabetCredit").innerHTML =
          '<a href="' + current.referenceUrl + '" target="_blank">Open the ASL manual alphabet chart on Lifeprint</a>';
        history.replaceState(null, "", "#" + id);
      } else {
        tutorial.src = "";
        tutorialSection.style.display = "none";
        alphabetReference.style.display = "none";
        colorReference.style.display = "none";
        history.replaceState(null, "", "#" + id);
      }
      document.getElementById("instructionsHeading").textContent = isLetter
        ? "Step 3: Practice the letter"
        : "Step 2: Instructions";
      document.getElementById("cameraHeading").textContent = isLetter
        ? "Step 4: Get camera feedback"
        : "Step 3: Try it";
      document.getElementById("instructions").innerHTML =
        current.instructions.map(t => "<li>" + t + "</li>").join("");

      resetSign();
      flashUntil = 0;
      signEl.textContent = "";
      stepsEl.textContent = "";
      hintEl.textContent = "";
      debugEl.textContent = "";
      if (isColor) renderSteps();
      statusEl.textContent = running
        ? current.type === "liveSpelling"
          ? "Camera on. Form a letter with one hand and pinch with the other to add it."
          : current.type === "letter"
          ? current.letter === "Z"
            ? "Camera on. Touch the four numbered Z points in order."
            : "Camera on. Hold the letter " + current.letter + " steady."
          : "Camera on. Make the sign: " + current.label + "."
        : "Camera is off.";
    }

    function canOpenLetter(letter) {
      if (!alphabetVideoCompleted) return false;
      if (completedLetters.size === alphabetLetters.length) return true;
      return alphabetPracticeStarted &&
        alphabetLetters.indexOf(letter) <= completedLetters.size;
    }

    function canOpenColor(id) {
      if (!colorVideoCompleted) return false;
      if (completedColors.size === colorSigns.length) return true;
      return completedColors.has(id) || (colorPracticeStarted && getNextColor()?.id === id);
    }

    function updateAlphabetAccess() {
      const allComplete = completedLetters.size === alphabetLetters.length;
      alphabetCompleteEl.style.display =
        allComplete && (!current || current.type === "letter") ? "block" : "none";
      for (let index = 0; index < alphabetLetters.length; index++) {
        const letter = alphabetLetters[index];
        const button = tabs["letter-" + letter.toLowerCase()];
        button.disabled = !alphabetVideoCompleted ||
          (!allComplete && (!alphabetPracticeStarted || index > completedLetters.size));
      }
    }

    function updateColorAccess() {
      const allComplete = completedColors.size === colorSigns.length;
      colorCompleteEl.style.display =
        allComplete && (!current || current.type === "color") ? "block" : "none";
      for (let index = 0; index < colorSigns.length; index++) {
        const color = colorSigns[index];
        tabs[color.id].disabled = !colorVideoCompleted ||
          (!allComplete && !completedColors.has(color.id) &&
            (!colorPracticeStarted || getNextColor()?.id !== color.id));
      }
    }

    function beginAlphabetPractice() {
      if (!alphabetVideoCompleted) return;
      alphabetPracticeStarted = true;
      alphabetLessonEl.style.display = "none";
      alphabetCompleteEl.style.display =
        completedLetters.size === alphabetLetters.length ? "block" : "none";
      alphabetGrid.style.display = "grid";
      backToAlphabet.style.display = "block";
      colorGrid.style.display = "none";
      updateAlphabetAccess();
      const nextLetter = alphabetLetters[completedLetters.size];
      if (nextLetter) selectSign("letter-" + nextLetter.toLowerCase());
    }

    function beginColorPractice() {
      if (!colorVideoCompleted) return;
      const nextColor = getNextColor();
      if (!nextColor) {
        showColors();
        return;
      }
      colorPracticeStarted = true;
      colorLessonEl.style.display = "none";
      colorGrid.style.display = "grid";
      backToColors.style.display = "block";
      updateColorAccess();
      selectSign(nextColor.id);
    }

    function updateLetterNavigator() {
      const isLetter = current?.type === "letter";
      letterNavigator.style.display = isLetter ? "flex" : "none";
      if (!isLetter) return;

      const index = current.letter.charCodeAt(0) - 65;
      const completedCount = completedLetters.size;
      previousLetter.disabled = index === 0;
      nextLetter.disabled = (index === 25 && completedCount !== 26) ||
        (completedCount !== alphabetLetters.length && !completedLetters.has(current.letter));
      previousLetter.textContent = index === 0
        ? "← Previous"
        : `← ${String.fromCharCode(64 + index)}`;
      nextLetter.textContent = index === 25
        ? (completedCount === 26 ? "Choose any letter →" : "Last letter")
        : `Next: ${String.fromCharCode(66 + index)} →`;
      letterProgress.textContent = completedCount === 26
        ? "Alphabet complete! 26/26"
        : `Letter ${current.letter} of 26 · ${completedCount}/26 correct · ` +
          (completedLetters.has(current.letter)
            ? "Next is unlocked"
            : "Hold the correct shape to unlock Next");
    }

    function updateColorNavigator() {
      const isColor = current?.type === "color";
      colorNavigator.style.display = isColor ? "flex" : "none";
      if (!isColor) return;

      const index = colorSigns.findIndex(color => color.id === current.color.id);
      const completedCount = completedColors.size;
      const allComplete = completedCount === colorSigns.length;
      const previous = colorSigns[index - 1];
      const next = colorSigns[index + 1];
      const nextRequiredColor = getNextColor();
      previousColor.disabled = !previous || !canOpenColor(previous.id);
      nextColor.disabled = !allComplete &&
        (!completedColors.has(current.color.id) || !next || !canOpenColor(next.id));
      previousColor.textContent = index === 0
        ? "← Previous"
        : `← ${previous.label}`;
      nextColor.textContent = index === colorSigns.length - 1
        ? (allComplete ? "Choose any color →" : "Last color")
        : `Next: ${next.label} →`;
      colorProgress.textContent = allComplete
        ? `Colors complete! ${colorSigns.length}/${colorSigns.length}`
        : `Color ${index + 1} of ${colorSigns.length} · ${completedCount}/${colorSigns.length} correct · ` +
          (completedColors.has(current.color.id)
            ? `Next to learn: ${nextRequiredColor?.label}`
            : "Complete this sign to unlock Next");
    }

    function markColorComplete() {
      if (current?.type !== "color") return;
      const nextColor = getNextColor();
      if (nextColor?.id !== current.color.id) return;
      completedColors.add(current.color.id);
      saveColorProgress();
      updateColorNavigator();
      updateColorAccess();
    }

    for (const key in tabs) tabs[key].addEventListener("click", () => {
      if (tabs[key].disabled) return;
      selectSign(key);
    });
    backToAlphabet.addEventListener("click", () => {
      history.replaceState(null, "", "#alphabet");
      showAlphabet();
    });
    backToColors.addEventListener("click", showColors);
    startAlphabetButton.addEventListener("click", beginAlphabetPractice);
    startColorPracticeButton.addEventListener("click", beginColorPractice);
    startLiveSpellingButton.addEventListener("click", () => selectSign("live-spelling"));
    liveSpellBackspace.addEventListener("click", () => {
      liveSpellText = liveSpellText.slice(0, -1);
      renderLiveSpellText();
    });
    liveSpellClear.addEventListener("click", () => {
      liveSpellText = "";
      renderLiveSpellText();
    });
    confirmAlphabetVideoButton.addEventListener("click", markAlphabetVideoComplete);
    confirmColorVideoButton.addEventListener("click", markColorVideoComplete);
    previousLetter.addEventListener("click", () => {
      if (current?.type !== "letter") return;
      const index = current.letter.charCodeAt(0) - 65;
      if (index > 0) selectSign("letter-" + String.fromCharCode(96 + index));
    });
    nextLetter.addEventListener("click", () => {
      if (current?.type !== "letter" || !completedLetters.has(current.letter)) return;
      const index = current.letter.charCodeAt(0) - 65;
      if (index < 25) selectSign("letter-" + String.fromCharCode(98 + index));
      else if (completedLetters.size === alphabetLetters.length) {
        history.replaceState(null, "", "#alphabet");
        showAlphabet();
      }
    });
    previousColor.addEventListener("click", () => {
      if (current?.type !== "color") return;
      const index = colorSigns.findIndex(color => color.id === current.color.id);
      if (index > 0) selectSign(colorSigns[index - 1].id);
    });
    nextColor.addEventListener("click", () => {
      if (current?.type !== "color" || !completedColors.has(current.color.id)) return;
      const index = colorSigns.findIndex(color => color.id === current.color.id);
      if (index < colorSigns.length - 1) selectSign(colorSigns[index + 1].id);
      else if (completedColors.size === colorSigns.length) {
        history.replaceState(null, "", "#colors");
        showColors();
      }
    });
    const requestedSign = location.hash.slice(1);
    if (requestedSign === "colors") showColors();
    else if (SIGNS[requestedSign]?.type === "color") {
      showColors();
      selectSign(requestedSign);
    }
    else if (SIGNS[requestedSign]?.type === "liveSpelling") selectSign(requestedSign);
    else if (requestedSign === "alphabet" || SIGNS[requestedSign]?.type === "letter") showAlphabet();
    else if (tabs[requestedSign]) selectSign(requestedSign);

    // ---------- Load MediaPipe + models (only the first time) ----------
    async function loadModels() {
      const letterMode = current.type === "letter" || current.type === "liveSpelling";
      const needsPose = Boolean(current.requiresPose);
      if (handLandmarker && (letterMode || (faceLandmarker && (!needsPose || poseLandmarker)))) return;
      statusEl.textContent = "Loading MediaPipe library...";
      mp = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
      const { FaceLandmarker, HandLandmarker, PoseLandmarker, FilesetResolver } = mp;

      statusEl.textContent = "Loading models (can take a little while)...";
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      if (!handLandmarker) {
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" },
          runningMode: "VIDEO", numHands: 2
        });
      }
      if (!letterMode) {
        if (!faceLandmarker) {
          faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task" },
            runningMode: "VIDEO", numFaces: 1
          });
        }
        if (needsPose && !poseLandmarker) {
          if (!poseModelPromise) {
            poseModelPromise = PoseLandmarker.createFromOptions(vision, {
              baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task" },
              runningMode: "VIDEO", numPoses: 1
            }).then(model => {
              poseLandmarker = model;
              return model;
            }).catch(error => {
              poseModelPromise = null;
              throw error;
            });
          }
          await poseModelPromise;
        }
      }
    }

    async function loadAlphabetClassifier() {
      if (alphabetModel) return;
      if (!alphabetModelPromise) {
        alphabetModelPromise = (async () => {
          const response = await fetch("assets/asl-letter-model.json");
          if (!response.ok) throw new Error("The alphabet classifier could not be loaded.");
          const model = await response.json();
          if (model.labels?.length !== 26 ||
              model.batchNorm?.gamma?.length !== 42 ||
              model.dense?.length !== 4) {
            throw new Error("The alphabet classifier file has an invalid format.");
          }
          let inputSize = 42;
          for (const layer of model.dense) {
            if (layer.weights?.length !== inputSize ||
                !layer.bias?.length ||
                layer.weights.some(row => row.length !== layer.bias.length)) {
              throw new Error("The alphabet classifier file has invalid layer dimensions.");
            }
            inputSize = layer.bias.length;
          }
          if (inputSize !== model.labels.length) {
            throw new Error("The alphabet classifier output does not match its letter labels.");
          }
          alphabetModel = model;
        })();
      }
      try {
        await alphabetModelPromise;
      } catch (e) {
        alphabetModelPromise = null;
        throw e;
      }
    }

    function classifyLetter(hand, handedness, trackedState) {
      const baseX = hand[0].x * canvas.width;
      const baseY = hand[0].y * canvas.height;
      const features = [];
      for (const point of hand) {
        const x = point.x * canvas.width - baseX;
        const y = point.y * canvas.height - baseY;
        features.push(handedness === "Right" ? -x : x, y);
      }
      const scale = Math.max(...features.map(Math.abs));
      if (!scale) return null;
      const inputs = features.map(value => value / scale);
      const norm = alphabetModel.batchNorm;
      let values = inputs.map((value, index) =>
        (norm.gamma[index] * (value - norm.mean[index])) /
          Math.sqrt(norm.variance[index] + norm.epsilon) + norm.beta[index]
      );

      for (let layerIndex = 0; layerIndex < alphabetModel.dense.length; layerIndex++) {
        const layer = alphabetModel.dense[layerIndex];
        const next = layer.bias.slice();
        for (let i = 0; i < values.length; i++) {
          for (let j = 0; j < next.length; j++) {
            next[j] += values[i] * layer.weights[i][j];
          }
        }
        if (layerIndex === alphabetModel.dense.length - 1) {
          const largest = Math.max(...next);
          const exponentials = next.map(value => Math.exp(value - largest));
          const total = exponentials.reduce((sum, value) => sum + value, 0);
          values = exponentials.map(value => value / total);
        } else {
          values = next.map(value => {
            const softplus = value > 20 ? value : Math.log1p(Math.exp(value));
            return value * Math.tanh(softplus);
          });
        }
      }

      let bestIndex = 0;
      for (let i = 1; i < values.length; i++) {
        if (values[i] > values[bestIndex]) bestIndex = i;
      }
      const confidence = values[bestIndex];
      const letter = alphabetModel.labels[bestIndex];
      const acceptance = trackedState && ["N", "R", "S"].includes(letter)
        ? { confidence: 0.35, frames: 3 }
        : ["A", "D", "P", "S", "T", "U"].includes(letter)
          ? { confidence: 0.4, frames: 3 }
          : { confidence: 0.6, frames: 5 };
      const state = trackedState || {
        candidate: predictionCandidate,
        frames: predictionCandidateFrames,
        letter: predictedLetter,
        confidence: predictedConfidence
      };
      if (!letter || confidence < acceptance.confidence) {
        state.candidate = "";
        state.frames = 0;
        state.letter = "";
        state.confidence = 0;
      } else {
        if (letter === state.candidate) state.frames++;
        else {
          state.candidate = letter;
          state.frames = 1;
          if (trackedState) {
            state.letter = "";
            state.confidence = 0;
          }
        }
        if (state.frames >= acceptance.frames) {
          state.letter = letter;
          state.confidence = confidence;
        }
      }
      if (!trackedState) {
        predictionCandidate = state.candidate;
        predictionCandidateFrames = state.frames;
        predictedLetter = state.letter;
        predictedConfidence = state.confidence;
      }
      return {
        letter: confidence >= acceptance.confidence ? letter : "",
        candidateLetter: letter,
        confidence,
        predictedLetter: state.letter,
        predictedConfidence: state.confidence
      };
    }

    function updateZTrace(hand) {
      if (zTrace?.complete) return { complete: true, message: "Nice! Z recognized." };
      if (!zTrace) zTrace = { nextPoint: 0, targetFrames: 0, complete: false };
      const fingers = fingerStates(hand);
      if (!fingers.index || fingers.middle || fingers.ring || fingers.pinky) {
        zTrace.targetFrames = 0;
        return { complete: false, message: "Extend your index finger and curl the other fingers." };
      }

      const tip = {
        x: (1 - hand[8].x) * canvas.width,
        y: hand[8].y * canvas.height
      };
      const target = Z_GUIDE_POINTS[zTrace.nextPoint];
      const targetPixels = { x: target.x * canvas.width, y: target.y * canvas.height };
      const finalPoint = zTrace.nextPoint === 3;
      const tolerance = Math.min(canvas.width, canvas.height) * (finalPoint ? 0.18 : 0.08);
      const distance = d(tip, targetPixels);
      zTrace.targetFrames = distance <= tolerance
        ? zTrace.targetFrames + 1
        : 0;
      if (zTrace.targetFrames >= (finalPoint ? 1 : 3)) {
        zTrace.nextPoint++;
        zTrace.targetFrames = 0;
        if (zTrace.nextPoint === Z_GUIDE_POINTS.length) {
          zTrace.complete = true;
          return { complete: true, message: "Nice! Z recognized." };
        }
      }

      const targetNumber = zTrace.nextPoint + 1;
      const position = ["top-left", "top-right", "bottom-left", "bottom-right"][zTrace.nextPoint];
      return {
        complete: false,
        message: finalPoint
          ? `Point 4: fingertip is ${Math.round(distance)} px away; the target zone is ${Math.round(tolerance)} px.`
          : `Touch point ${targetNumber} (${position}) with your index fingertip.`
      };
    }

    function drawZGuide(hand) {
      if (current?.type !== "letter" || current.letter !== "Z") return;
      const shortSide = Math.min(canvas.width, canvas.height);
      const nextPoint = zTrace?.nextPoint || 0;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
      ctx.lineWidth = 3;
      Z_GUIDE_POINTS.forEach((point, index) => {
        const x = (1 - point.x) * canvas.width;
        const y = point.y * canvas.height;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      Z_GUIDE_POINTS.forEach((point, index) => {
        const x = (1 - point.x) * canvas.width;
        const y = point.y * canvas.height;
        const reached = index < nextPoint;
        const active = index === nextPoint;
        if (active) {
          ctx.beginPath();
          ctx.arc(x, y, shortSide * (index === 3 ? 0.18 : 0.08), 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 212, 0, 0.2)";
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(x, y, shortSide * (active && index === 3 ? 0.075 : 0.055), 0, Math.PI * 2);
        ctx.fillStyle = reached ? "#6fcf97" : index === nextPoint ? "#ffd400" : "#ffffff";
        ctx.strokeStyle = "#286d6b";
        ctx.lineWidth = 3;
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(-1, 1);
        ctx.fillStyle = "#263d3d";
        ctx.font = "bold 16px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(index + 1), 0, 0);
        ctx.restore();
      });
      if (hand) {
        ctx.beginPath();
        ctx.arc(hand[8].x * canvas.width, hand[8].y * canvas.height,
          shortSide * 0.025, 0, Math.PI * 2);
        ctx.strokeStyle = "#00d8ff";
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawColorGuide(face) {
      if (current?.type !== "color" || !face) return;
      const mode = current.color.mode;
      let start, end;
      if (mode === "traceLine") {
        [start, end] = blackGuidePoints(face);
      } else if (mode === "lipSwipe" || mode === "chinSwipe") {
        const source = face[mode === "chinSwipe" ? 152 : 14];
        const faceHeight = frameDistance(face[10], face[152]);
        start = { x: source.x * canvas.width, y: source.y * canvas.height };
        end = { x: start.x, y: start.y + faceHeight * 0.18 };
      } else {
        return;
      }
      const radius = Math.min(canvas.width, canvas.height) * 0.035;
      const started = mode === "traceLine" ? colorTraceStarted : Boolean(colorStartPoint);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.setLineDash([8, 7]);
      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.setLineDash([]);

      if (colorTraceTrail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(colorTraceTrail[0].x, colorTraceTrail[0].y);
        for (const point of colorTraceTrail.slice(1)) ctx.lineTo(point.x, point.y);
        ctx.strokeStyle = "#35d18a";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      [start, end].forEach((point, index) => {
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = index === 0 && !started || index === 1 && started
          ? "#ffd400"
          : started && index === 0 ? "#6fcf97" : "#ffffff";
        ctx.strokeStyle = "#286d6b";
        ctx.lineWidth = 3;
        ctx.fill();
        ctx.stroke();
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.scale(-1, 1);
        ctx.fillStyle = "#263d3d";
        ctx.font = "bold 16px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(index + 1), 0, 0);
        ctx.restore();
      });
      ctx.restore();
    }

    // ---------- Camera on / off ----------
    async function startCamera() {
      errorEl.textContent = "";
      toggleBtn.disabled = true;
      try {
        statusEl.textContent = "Requesting camera access...";
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 480 },
              height: { ideal: 360 },
              frameRate: { ideal: 24, max: 30 }
            }
          });
        } catch (e) { showError("opening the camera", e); throw e; }

        video.srcObject = stream;
        await new Promise(r => video.onloadeddata = r);
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        wrap.style.aspectRatio = canvas.width + " / " + canvas.height;

        try { await loadModels(); }
        catch (e) { showError("loading the models (check your internet connection)", e); throw e; }
        if (current.type === "letter" || current.type === "liveSpelling") {
          statusEl.textContent = "Loading the alphabet recognition model...";
          try { await loadAlphabetClassifier(); }
          catch (e) { showError("loading the alphabet classifier", e); throw e; }
        }

        drawing = new mp.DrawingUtils(ctx);
        placeholder.style.display = "none";
        resetSign();
        running = true;
        toggleBtn.textContent = "Turn camera off";
        toggleBtn.classList.add("on");
        statusEl.textContent = current.type === "liveSpelling"
          ? "Camera on. Form a letter with one hand and pinch with the other to add it."
          : current.type === "letter"
            ? current.letter === "Z"
              ? "Camera on. Touch the four numbered Z points in order."
              : "Camera on. Hold a letter handshape steady."
            : "Camera on. Make the sign: " + current.label + ".";
        loop();
      } catch (e) {
        stopCamera();
        statusEl.textContent = "Something went wrong (see the error below).";
      }
      toggleBtn.disabled = false;
    }

    function stopCamera() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null;
      video.srcObject = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      placeholder.style.display = "flex";
      toggleBtn.textContent = "Turn camera on";
      toggleBtn.classList.remove("on");
      signEl.textContent = "";
      stepsEl.textContent = "";
      hintEl.textContent = "";
      debugEl.textContent = "";
      alphabetPredictionEl.textContent = "";
      if (current?.type === "liveSpelling") {
        liveSpellPreview.textContent = "Camera off";
        liveSpellStatus.textContent = "Turn the camera on to continue spelling.";
        livePinchLatched = false;
        livePinchControlIdentity = "";
      }
      if (!errorEl.textContent) statusEl.textContent = "Camera is off.";
    }

    toggleBtn.addEventListener("click", () => {
      if (running) stopCamera(); else startCamera();
    });

    function renderSteps() {
      const done = phase === "done";
      if (current.type === "twoStep") {
        const s1 = phase === "atStart" || done;
        stepsEl.textContent =
          (s1 ? "[done] " : "[ ] ") + "1. " + current.step1 + "\n" +
          (done ? "[done] " : "[ ] ") + "2. " + current.step2;
      } else if (current.type === "taps") {
        const shapeDone = phase === "shapeReady" || done;
        stepsEl.textContent =
          (shapeDone ? "[done] " : "[ ] ") + "1. Show the W (hold it until confirmed)\n" +
          (taps >= 1 || done ? "[done] " : "[ ] ") + "2. First tap on your chin\n" +
          (taps >= 2 || done ? "[done] " : "[ ] ") + "3. Second tap on your chin";
      } else if (current.type === "nod") {
        stepsEl.textContent =
          (phase !== "idle" || done ? "[done] " : "[ ] ") + "1. Close your fingers into an S hand\n" +
          (done ? "[done] " : "[ ] ") + "2. Nod up and down " + current.motionsNeeded + " times";
      } else if (current.type === "fingerWave") {
        const shapeDone = phase === "shapeReady" || done;
        stepsEl.textContent =
          (shapeDone ? "[done] " : "[ ] ") + "1. Hold an open hand with your palm facing outward\n" +
          (done ? "[done] " : "[ ] ") + `2. Bend and straighten your fingers (${fingerWaveCount}/${current.wavesNeeded})`;
      } else if (current.type === "pinch") {
        stepsEl.textContent =
          (phase !== "idle" || done ? "[done] " : "[ ] ") + "1. Bring index and middle fingertips near your thumb\n" +
          (pinchCount >= current.pinchesNeeded || done ? "[done] " : "[ ] ") + "2. Close and release twice\n" +
          (headShakeCount >= current.headShakesNeeded || done ? "[done] " : "[ ] ") + "3. Shake your head side to side";
      } else if (current.type === "motion") {
        stepsEl.textContent =
          (phase !== "idle" || done ? "[done] " : "[ ] ") + "1. Make the handshape\n" +
          (done ? "[done] " : "[ ] ") + "2. Move forward and back " + current.motionsNeeded + " times";
      } else if (current.type === "circle") {
        stepsEl.textContent =
          (phase !== "idle" || done ? "[done] " : "[ ] ") + "1. Make the " + current.label + " handshape\n" +
          (done ? "[done] " : "[ ] ") + "2. Make " + current.circlesNeeded + " smooth circles over your chest";
      } else if (current.type === "lift") {
        stepsEl.textContent =
          (phase !== "idle" || done ? "[done] " : "[ ] ") + "1. Place an A or S fist on your open palm\n" +
          (done ? "[done] " : "[ ] ") + "2. Lift both hands together";
      } else if (current.type === "liveSpelling") {
        stepsEl.textContent =
          "1. Make a steady ASL letter with one hand\n" +
          "2. Pinch with the other hand to add it; release before the next letter";
      } else if (current.type === "letter") {
        stepsEl.textContent =
          "Practice target: " + current.letter + "\n" +
          (current.letter === "Z"
            ? "Touch the four numbered camera dots with your index fingertip, in order."
            : "Hold each handshape steady; the live estimate appears below the camera.");
      } else if (current.type === "color") {
        stepsEl.textContent = current.color.letterStep
          ? (colorShapeReady ? "[done] " : "[ ] ") + "1. Hold the ASL " +
            current.color.letterStep + " handshape until confirmed\n" +
            (colorShapeReady ? "[ ] " : "[locked] ") + "2. " + current.color.actionPrompt
          : (done ? "[done] " : "[ ] ") + "Practice the ASL sign for " + current.label + "\n" +
            "Camera feedback is experimental; use the color reference image to check your sign.";
      }
    }

    // ---------- Main loop ----------
    let lastTime = -1;
    function loop() {
      if (!running) return;
      if (video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        const now = performance.now();
        const { FaceLandmarker, HandLandmarker, PoseLandmarker } = mp;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const faceRes = faceLandmarker &&
          current.type !== "letter" && current.type !== "liveSpelling"
          ? faceLandmarker.detectForVideo(canvas, now)
          : null;
        const handRes = handLandmarker.detectForVideo(canvas, now);
        frameCount++;
        if (poseLandmarker && current.requiresPose && frameCount % POSE_FRAME_INTERVAL === 0) {
          const poseRes = poseLandmarker.detectForVideo(canvas, now);
          cachedPose = poseRes.landmarks.length > 0 ? poseRes.landmarks[0] : null;
        }

        const face = faceRes && faceRes.faceLandmarks.length > 0 ? faceRes.faceLandmarks[0] : null;
        const hands = handRes.landmarks;
        let hand;
        let livePrediction = null;
        let liveControlPinch = false;
        let liveControlPinchIdentity = "";
        if (current.type === "liveSpelling") {
          const liveHands = hands.map((detectedHand, index) => {
            const handedness = handRes.handedness?.[index]?.[0]?.categoryName;
            const identity = handedness || `hand-${index}`;
            let state = liveLetterStates.get(identity);
            if (!state) {
              state = { candidate: "", frames: 0, letter: "", confidence: 0 };
              liveLetterStates.set(identity, state);
            }
            const ratio = thumbIndexPinchRatio(detectedHand);
            const wasPinched = livePinchStates.get(identity) || false;
            const pinched = wasPinched ? ratio <= 0.55 : ratio <= 0.35;
            livePinchStates.set(identity, pinched);
            const prediction = handedness
              ? classifyLetter(detectedHand, handedness, state)
              : null;
            return { detectedHand, identity, pinched, prediction };
          });
          const visibleHands = new Set(liveHands.map(candidate => candidate.identity));
          for (const identity of liveLetterStates.keys()) {
            if (!visibleHands.has(identity)) liveLetterStates.delete(identity);
          }
          for (const identity of livePinchStates.keys()) {
            if (!visibleHands.has(identity)) livePinchStates.delete(identity);
          }
          const previousSigner = liveHands.find(candidate =>
            candidate.identity === liveSignerIdentity &&
            candidate.prediction?.predictedLetter
          );
          const bestPrediction = liveHands.reduce((best, candidate) => {
            const score = item => item.prediction?.predictedConfidence ||
              item.prediction?.confidence || 0;
            return !best || score(candidate) > score(best) ? candidate : best;
          }, null);
          const selected = previousSigner || bestPrediction;
          hand = selected?.detectedHand || null;
          livePrediction = selected?.prediction || null;
          if (selected) {
            liveSignerIdentity = selected.identity;
            const controlHand = liveHands.find(candidate =>
              candidate.identity !== selected.identity && candidate.pinched
            );
            liveControlPinch = Boolean(controlHand);
            liveControlPinchIdentity = controlHand?.identity || "";
          }
          if (liveControlPinch) {
            if (!livePinchLatched || livePinchControlIdentity !== liveControlPinchIdentity) {
              livePinchLatched = false;
              livePinchControlIdentity = liveControlPinchIdentity;
            }
          } else {
            const released = liveHands.some(candidate =>
              candidate.identity === livePinchControlIdentity && !candidate.pinched
            );
            if (!livePinchLatched || released) {
              livePinchLatched = false;
              livePinchControlIdentity = "";
            }
          }
        } else {
          hand = selectSignHand(hands, current);
        }
        const pose = cachedPose;
        const chest = chestAnchor(pose, canvas.width, canvas.height);

        if (pose && current.requiresPose) {
          if (current.type !== "color" || current.color.mode === "chestPull") {
            drawing.drawConnectors(pose, PoseLandmarker.POSE_CONNECTIONS,
              { color: "#3f8f8c", lineWidth: 2 });
          }
          if (current.requiresPose && chest) {
            ctx.beginPath();
            ctx.arc(chest.point.x * canvas.width, chest.point.y * canvas.height, 10, 0, Math.PI * 2);
            ctx.strokeStyle = "#FFD400";
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        }

        if (face) {
          drawing.drawConnectors(face, FaceLandmarker.FACE_LANDMARKS_CONTOURS,
            { color: "#00BFFF", lineWidth: 1 });
          // Yellow circle: where your fingertips should go (for Water, only after the W is confirmed)
          if (current.target && (current.type === "twoStep" || phase !== "idle")) {
            const p = current.target(face);
            ctx.beginPath();
            ctx.arc(p.x * canvas.width, p.y * canvas.height, 14, 0, Math.PI * 2);
            ctx.strokeStyle = "#FFD400";
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        }
        for (const detectedHand of hands) {
          drawing.drawConnectors(detectedHand, HandLandmarker.HAND_CONNECTIONS,
            { color: "#00FF00", lineWidth: 4 });
          drawing.drawLandmarks(detectedHand, { color: "#FF0000", radius: 3 });
        }
        drawZGuide(hand);
        drawColorGuide(face);

        if (phase === "done" && now > doneUntil) resetSign();

        let hint = "";

        if (hand && (face || current.type === "letter" || current.type === "liveSpelling")) {
          lastSeen = now;
          const dist = current.distance ? current.distance(hand, face) : null;
          const s = fingerStates(hand);
          const fingerText = `index=${+s.index} middle=${+s.middle} ring=${+s.ring} pinky=${+s.pinky}`;

          if (current.type === "liveSpelling") {
            const stableLetter = livePrediction?.predictedLetter || "";
            const currentLetter = stableLetter || livePrediction?.letter ||
              livePrediction?.candidateLetter || "";
            liveSpellPreview.textContent = currentLetter
              ? `${stableLetter ? "" : "Maybe "}${currentLetter} (${Math.round((livePrediction?.predictedConfidence || livePrediction?.confidence || 0) * 100)}%)`
              : "Waiting for a clear handshape...";

            if (liveControlPinch && !livePinchLatched) {
              if (stableLetter) {
                liveSpellText += stableLetter;
                renderLiveSpellText();
                livePinchLatched = true;
                liveSpellStatus.textContent = `Added ${stableLetter}. Release the pinch before the next letter.`;
              } else {
                liveSpellStatus.textContent = "Pinch detected. Hold the letter steady until it is recognized.";
              }
            } else if (!liveControlPinch) {
              liveSpellStatus.textContent = hands.length < 2
                ? "Show both hands: sign with one and pinch with the other to add a letter."
                : stableLetter
                  ? `Recognized ${stableLetter}. Pinch with your other hand to add it.`
                  : currentLetter
                    ? `I think this may be ${currentLetter}. Hold the handshape steady.`
                    : "Make a letter with one hand and hold it steady.";
            }

            if (hands.length < 2) {
              hint = "Show both hands: one to sign a letter, the other to pinch and save it.";
            } else if (!currentLetter) {
              hint = "Hold one ASL letter steady while keeping your other hand in view.";
            } else if (liveControlPinch && livePinchLatched) {
              hint = "Letter saved. Release the pinch before signing the next letter.";
            } else if (liveControlPinch) {
              hint = "Pinch detected. Keep the letter steady while it is recognized.";
            } else {
              hint = `I see ${currentLetter}. Pinch with your other hand to add it.`;
            }
            debugEl.textContent =
              `letter: ${stableLetter || currentLetter || "not recognized"}\n` +
              `pinch on other hand: ${liveControlPinch ? "yes" : "no"}\n` +
              `hands visible: ${hands.length}`;

          } else if (current.type === "letter") {
            let result = null;
            let zFeedback = "";
            if (current.letter === "Z") {
              const trace = updateZTrace(hand);
              zFeedback = trace.message;
              if (trace.complete) {
                predictedLetter = "Z";
                predictedConfidence = 1;
              } else {
                predictedLetter = "";
                predictedConfidence = 0;
              }
            } else {
              const handIndex = hands.indexOf(hand);
              const handedness = handRes.handedness?.[handIndex]?.[0]?.categoryName;
              result = handedness ? classifyLetter(hand, handedness) : null;
            }
            const estimatedLetter = predictedLetter || result?.letter;
            if (current.letter === "T" && ["A", "S"].includes(estimatedLetter)) {
              hint = "For T, tuck your thumb tip between your index and middle fingers. A rests beside the fist; S crosses the closed fingers.";
            } else if (current.letter === "U" && estimatedLetter === "V") {
              hint = "I see V. For U, keep your index and middle fingers touching while the other fingers stay folded.";
            } else if (predictedLetter === current.letter) {
              const nextRequiredLetter = alphabetLetters[completedLetters.size];
              if (!completedLetters.has(current.letter) && current.letter === nextRequiredLetter) {
                completedLetters.add(current.letter);
                saveAlphabetProgress();
                updateLetterNavigator();
                updateAlphabetAccess();
              }
              hint = completedLetters.size === alphabetLetters.length
                ? `Congratulations! You completed A–Z. You can now practice any letter.`
                : `Correct! You made ${current.letter}. Use the Next arrow when you're ready.`;
            } else if (current.letter === "Z") {
              hint = zFeedback;
            } else if (predictedLetter) {
              hint = `I see ${predictedLetter}, not ${current.letter}. Compare your fingers with the ${current.letter} chart and try again.`;
            } else if (result && result.letter) {
              hint = `I think this might be ${result.letter}. Hold your hand still to confirm.`;
            } else {
              hint = "I can't tell yet. Center one hand, keep it in view, and hold the shape still.";
            }
            debugEl.textContent = "";

          } else if (current.type === "color") {
            const handIndex = hands.indexOf(hand);
            const handedness = handRes.handedness?.[handIndex]?.[0]?.categoryName;
            const result = updateColorGesture(current, hand, hands, face, chest, handedness);
            if (result.done) {
              phase = "done";
              doneUntil = now + SHOW_MS;
              markColorComplete();
            }
            hint = phase === "done" ? "Nice! Sign detected." : result.hint;
            debugEl.textContent = `color: ${current.label}\nphase: ${phase}\nmovement count: ${colorRepetitions}`;

          } else if (current.type === "fingerWave") {
            const fingers = extendedCount(hand);
            const openHand = current.shapeOK(hand);
            const curledFingers = fingers <= 2;

            if (phase === "idle" && openHand) {
              phase = "shapeReady";
              fingerWaveState = "open";
              fingerWaveCount = 0;
            } else if (phase === "shapeReady") {
              if (fingerWaveState === "open" && curledFingers) {
                fingerWaveState = "curled";
              } else if (fingerWaveState === "curled" && openHand) {
                fingerWaveState = "open";
                fingerWaveCount++;
                if (fingerWaveCount >= current.wavesNeeded) {
                  phase = "done";
                  doneUntil = now + SHOW_MS;
                }
              }
            }

            if (phase === "done") {
              hint = "Nice! Sign detected.";
            } else if (phase === "idle") {
              hint = current.shapeHint(hand);
            } else if (fingerWaveState === "curled") {
              hint = `Straighten your fingers again (${fingerWaveCount}/${current.wavesNeeded}).`;
            } else {
              hint = `Good! Bend your fingers toward your palm, then straighten them (${fingerWaveCount}/${current.wavesNeeded}).`;
            }
            debugEl.textContent =
              `fingers extended: ${fingers}\n` +
              `wave: ${fingerWaveCount}/${current.wavesNeeded}  state: ${fingerWaveState}\n` +
              `phase: ${phase}`;

          } else if (current.type === "twoStep") {
            // ===== Hello / Thank you: start position, then move away =====
            const fingers = extendedCount(hand);
            const flat = fingers >= current.minFingers;

            if (phase === "idle") {
              nearCount = (flat && dist < current.near) ? nearCount + 1 : 0;
              if (nearCount >= NEAR_FRAMES) { phase = "atStart"; t0 = now; }
            } else if (phase === "atStart") {
              if (dist > current.away) { phase = "done"; doneUntil = now + SHOW_MS; }
              else if (now - t0 > MAX_WAIT_MS) {
                resetSign();
                flash("Too slow, or not far enough. Move your hand clearly away from your face and try again.", now);
              }
            }

            if (phase === "idle") {
              if (!flat) hint = `Open your hand flat, fingers straight (I count ${fingers} extended, need ${current.minFingers}+).`;
              else if (dist >= current.near) hint = current.where(hand, face) +
                ` (distance ${dist.toFixed(2)}, needs to be under ${current.near})`;
              else hint = "Good position! Hold it for a moment...";
            } else if (phase === "atStart") {
              hint = `Good! Now move your hand away from your face, forward. (distance ${dist.toFixed(2)}, needs to pass ${current.away})`;
            } else if (phase === "done") {
              hint = "Nice! Sign detected.";
            }

            debugEl.textContent =
              `fingers extended: ${fingers} (need ${current.minFingers}+)\n` +
              `distance: ${dist.toFixed(2)}  (start < ${current.near}, away > ${current.away})\n` +
              `head tilt: ${Math.abs(headTilt(face)).toFixed(0)} degrees (not required)\n` +
              `phase: ${phase}`;

          } else if (current.type === "circle") {
            const shapeOK = current.shapeOK(hand);
            const atChest = chest && frameDistance(hand[0], chest.point) < chest.scale * 0.9;
            const dx = chest ? (hand[9].x - chest.point.x) * canvas.width : 0;
            const dy = chest ? (hand[9].y - chest.point.y) * canvas.height : 0;
            const radius = Math.hypot(dx, dy);
            const angle = Math.atan2(dy, dx);
            const minRadius = chest ? chest.scale * 0.08 : 0;
            const maxRadius = chest ? chest.scale * 1.5 : 0;

            if (phase === "idle") {
              if (shapeOK && atChest) {
                phase = "shapeReady";
                circleCount = 0;
                circleAngle = 0;
                circleLastAngle = null;
              }
            } else if (phase === "shapeReady") {
              if (!shapeOK) {
                resetSign();
                flash("Keep your " + current.label + " handshape while you circle.", now);
              } else if (!chest) {
                circleLastAngle = null;
              } else if (radius > maxRadius) {
                resetSign();
                flash("Keep the circular movement near your chest marker.", now);
              } else {
                if (radius >= minRadius) {
                  if (circleLastAngle !== null) {
                    let delta = angle - circleLastAngle;
                    if (delta > Math.PI) delta -= 2 * Math.PI;
                    else if (delta < -Math.PI) delta += 2 * Math.PI;
                    if (Math.abs(delta) < Math.PI / 2) circleAngle += delta;
                  }
                  circleLastAngle = angle;
                  circleCount = Math.floor(Math.abs(circleAngle) / (2 * Math.PI));
                } else {
                  circleLastAngle = null;
                }
                if (circleCount >= current.circlesNeeded) {
                  phase = "done";
                  doneUntil = now + SHOW_MS;
                }
              }
            }

            if (phase === "done") hint = "Nice! Sign detected.";
            else if (phase === "idle") {
              if (!chest) hint = "Keep both shoulders visible so I can find your chest.";
              else if (!shapeOK) hint = current.shapeHint(hand);
              else if (!atChest) hint = "Move your hand to the yellow chest marker.";
              else hint = "Good position! Make a smooth circle around the chest marker.";
            }
            else hint = `Circular movement: ${circleCount}/${current.circlesNeeded} circles.`;

            debugEl.textContent =
              `shape: ${shapeOK ? "yes" : "no"}\n` +
              `at chest: ${atChest ? "yes" : "no"}\n` +
              `circles: ${circleCount}/${current.circlesNeeded}\n` +
              `radius: ${chest ? (radius / chest.scale).toFixed(2) : "n/a"} shoulder widths\n` +
              `phase: ${phase}`;

          } else if (current.type === "lift") {
            const shapeOK = current.shapeOK(hand);
            const supportHand = hands.find(candidate =>
              candidate !== hand && extendedCount(candidate) >= 3);
            const handsTogether = supportHand &&
              frameDistance(hand[9], supportHand[9]) < (chest ? chest.scale * 0.65 : 0);
            const pairCenter = supportHand
              ? { x: (hand[9].x + supportHand[9].x) / 2, y: (hand[9].y + supportHand[9].y) / 2 }
              : null;
            const pairAtChest = chest && pairCenter &&
              frameDistance(pairCenter, chest.point) < chest.scale * 1.1;

            if (phase === "idle" && shapeOK && handsTogether && pairAtChest) {
              phase = "atStart";
              t0 = now;
              helpStartY = pairCenter.y * canvas.height;
            } else if (phase === "atStart") {
              if (!shapeOK || !supportHand || !handsTogether) {
                resetSign();
                flash("Keep the fist resting on your open palm.", now);
              } else if (helpStartY - pairCenter.y * canvas.height > chest.scale * 0.12) {
                phase = "done";
                doneUntil = now + SHOW_MS;
              } else if (now - t0 > MAX_WAIT_MS) {
                resetSign();
                flash("Lift both hands together, then try again.", now);
              }
            }

            if (phase === "done") hint = "Nice! Sign detected.";
            else if (phase === "atStart") hint = "Good! Lift both hands together.";
            else if (!chest) hint = "Keep both shoulders visible so I can find your chest.";
            else if (!shapeOK) hint = current.shapeHint(hand);
            else if (!supportHand) hint = "Show your other hand open, palm up.";
            else if (!handsTogether) hint = "Rest the fist on the open palm.";
            else if (!pairAtChest) hint = "Bring both hands together to the yellow chest marker.";
            else hint = "Good position! Lift both hands together.";
            debugEl.textContent =
              `shape: ${shapeOK ? "yes" : "no"}\n` +
              `support hand: ${supportHand ? "yes" : "no"}\n` +
              `hands together: ${handsTogether ? "yes" : "no"}\n` +
              `pair at chest: ${pairAtChest ? "yes" : "no"}\n` +
              `phase: ${phase}`;

          } else if (current.type === "pinch") {
            const ratio = current.pinchRatio(hand);

            if (phase === "idle" && ratio <= current.startOpenThreshold) {
              phase = "shapeReady";
              pinchCount = 0;
              pinchState = ratio <= current.closeThreshold ? "closed" : "open";
              pinchStartedAt = now;
              headShakeCount = 0;
              headShakePosition = headYaw(face);
              headShakeDirection = 0;
            } else if (phase === "shapeReady") {
              if (now - pinchStartedAt > current.gestureTimeout) {
                const countedPinches = pinchCount;
                const countedHeadShakes = headShakeCount;
                resetSign();
                flash(`I counted ${countedPinches} of ${current.pinchesNeeded} finger closures and ${countedHeadShakes} of ${current.headShakesNeeded} head shakes. Try again.`, now);
              } else {
                const yaw = headYaw(face);
                const headMovement = yaw - headShakePosition;
                if (Math.abs(headMovement) >= current.headShakeThreshold) {
                  const direction = Math.sign(headMovement);
                  if (headShakeDirection !== 0 && direction !== headShakeDirection) headShakeCount++;
                  headShakeDirection = direction;
                  headShakePosition = yaw;
                }

                if (pinchState === "open" && ratio <= current.closeThreshold) {
                  pinchCount++;
                  pinchState = "closed";
                } else if (pinchState === "closed" && ratio >= current.openThreshold) {
                  pinchState = "open";
                }
                if (pinchCount >= current.pinchesNeeded && headShakeCount >= current.headShakesNeeded) {
                  phase = "done";
                  doneUntil = now + SHOW_MS;
                }
              }
            }

            if (phase === "done") hint = "Nice! Sign detected.";
            else if (phase === "idle") hint = current.shapeHint(hand);
            else if (pinchCount >= current.pinchesNeeded && headShakeCount < current.headShakesNeeded) {
              hint = "Finger movement recognized. Shake your head gently from side to side.";
            }
            else if (pinchState === "closed") {
              hint = `Counted ${pinchCount}/${current.pinchesNeeded}. Open your fingertips away from your thumb, then close again.`;
            } else {
              hint = `Counted ${pinchCount}/${current.pinchesNeeded}. Bring your fingertips toward your thumb.`;
            }
            debugEl.textContent =
              `thumb to fingertip ratio: ${ratio.toFixed(2)}\n` +
              `start <= ${current.startOpenThreshold}, close <= ${current.closeThreshold}, reopen >= ${current.openThreshold}\n` +
              `pinches: ${pinchCount}/${current.pinchesNeeded}  state: ${pinchState}\n` +
              `head yaw: ${headYaw(face).toFixed(2)}  shakes: ${headShakeCount}/${current.headShakesNeeded}\n` +
              `phase: ${phase}`;

          } else if (current.type === "nod" || current.type === "motion") {
            const shapeOK = current.shapeOK(hand);
            const faceSize = d(face[10], face[152]);
            const position = current.type === "nod" ? hand[9].y : hand[9].x;
            const threshold = current.motionSize * faceSize;

            if (phase === "idle") {
              if (shapeOK) {
                phase = "shapeReady";
                motionPosition = position;
                motionDirection = 0;
                motionCount = 0;
              }
            } else if (phase === "shapeReady") {
              const movement = position - motionPosition;
              if (Math.abs(movement) > threshold) {
                const direction = Math.sign(movement);
                if (motionDirection !== 0 && direction !== motionDirection) motionCount++;
                motionDirection = direction;
                motionPosition = position;
              }
              if (!shapeOK) {
                resetSign();
                flash("Keep the " + current.label + " handshape while you make the movement.", now);
              } else if (motionCount >= current.motionsNeeded) {
                phase = "done";
                doneUntil = now + SHOW_MS;
              }
            }

            if (phase === "done") {
              hint = "Nice! Sign detected.";
            } else if (phase === "idle") {
              hint = shapeOK
                ? "Good handshape! Start the movement."
                : current.shapeHint(hand);
            } else if (current.type === "nod") {
              hint = `Nodding: ${motionCount}/${current.motionsNeeded} movements. Bend the fist up and down.`;
            } else {
              hint = `NO movement: ${motionCount}/${current.motionsNeeded}. Move the hand forward and back.`;
            }

            debugEl.textContent =
              `shape: ${shapeOK ? "yes" : "no"}\n` +
              `movement: ${motionCount}/${current.motionsNeeded}\n` +
              `position: ${position.toFixed(2)}  threshold: ${threshold.toFixed(2)}\n` +
              `phase: ${phase}`;

          } else {
            // ===== Water: first show the W, then tap the chin twice =====
            const shapeOK = current.shapeOK(hand);

            if (phase === "idle") {
              // Stage 1: hold the W until it is confirmed
              shapeCount = shapeOK ? shapeCount + 1 : 0;
              if (shapeCount >= current.shapeFrames) {
                phase = "shapeReady"; lastShapeSeen = now; taps = 0; tapState = "away";
              }
            } else if (phase === "shapeReady") {
              // Stage 2: tap the chin
              if (shapeOK) lastShapeSeen = now;

              if (taps === 0 && now - lastShapeSeen > current.shapeGrace) {
                resetSign();
                flash("I lost the W. Show the W again.", now);
              } else {
                if (tapState === "away" && shapeOK && dist < current.touch) {
                  tapState = "touching"; taps++; lastTap = now;
                } else if (tapState === "touching" && dist > current.release) {
                  tapState = "away";
                }
                if (taps > 0 && now - lastTap > current.tapWindow) {
                  flash(`I counted ${taps} tap${taps > 1 ? "s" : ""}. Water needs ${current.tapsNeeded} quick taps. Try again.`, now);
                  taps = 0; tapState = "away";
                }
                if (taps >= current.tapsNeeded) { phase = "done"; doneUntil = now + SHOW_MS; }
              }
            }

            if (phase === "done") {
              hint = "Nice! Sign detected.";
            } else if (phase === "idle") {
              hint = shapeOK
                ? `Good W! Hold it still... (${shapeCount}/${current.shapeFrames})`
                : current.shapeHint(hand);
            } else if (!shapeOK) {
              hint = "Keep the W shape. " + current.shapeHint(hand);
            } else if (taps === 0) {
              hint = "W confirmed! Now bring it to your chin and tap twice. " + chinWhere(hand, face) +
                ` (distance ${dist.toFixed(2)}, needs to be under ${current.touch})`;
            } else if (tapState === "touching") {
              hint = `Tap 1 counted! Now lift your hand slightly off your chin (distance ${dist.toFixed(2)}, needs to pass ${current.release}).`;
            } else {
              hint = "Now touch your chin again.";
            }

            debugEl.textContent =
              `fingers: ${fingerText}\n` +
              `W shape: ${shapeOK ? "yes" : "no"}   held: ${shapeCount}/${current.shapeFrames}\n` +
              `distance: ${dist.toFixed(2)}  (touch < ${current.touch}, lift > ${current.release})\n` +
              `taps: ${taps}/${current.tapsNeeded}   state: ${tapState}\n` +
              `phase: ${phase}\n` +
              `head tilt: ${Math.abs(headTilt(face)).toFixed(0)} degrees (not required)`;
          }
        } else {
          if (current.type === "twoStep" && phase === "atStart" && now - lastSeen > 800) {
            resetSign();
            flash("I lost your hand. Keep it in view while you move it.", now);
          }
          if (current.type === "taps" && phase === "idle") shapeCount = 0;
          if (current.type === "color" && current.color.letterStep) {
            colorShapeFrames = 0;
            colorShapeReady = false;
            colorLastPosition = null;
            colorDirection = 0;
          }
          if (current.type === "letter") {
            predictionCandidate = ""; predictionCandidateFrames = 0;
            predictedLetter = ""; predictedConfidence = 0;
            if (current.letter === "Z" && zTrace) zTrace.targetFrames = 0;
            else zTrace = null;
            hint = "I can't see your hand. Bring it into the camera view.";
            debugEl.textContent = "";
          } else if (current.type === "liveSpelling") {
            liveSpellPreview.textContent = "Waiting for a clear handshape...";
            liveSpellStatus.textContent = "Bring both hands into the camera view.";
            hint = "I can't see your hands. Bring them into the camera view.";
            debugEl.textContent = "";
          } else {
            hint = !face ? "I can't see your face. Center your face in the camera."
                         : "I can't see your hand. Bring it into the camera view.";
            debugEl.textContent = !face ? "(I can't see your face)" : "(I can't see your hand)";
          }
        }

        if (now < flashUntil && phase !== "done" && phase !== "atStart" && taps === 0) hint = flashMsg;
        hintEl.textContent = hint;

        if (current.type === "letter") {
          const isCorrect = predictedLetter === current.letter;
          signEl.textContent = isCorrect ? `Correct! ${current.letter} recognized.` : "Practice target: " + current.letter;
          alphabetPredictionEl.classList.toggle("correct", isCorrect);
          alphabetPredictionEl.classList.toggle("try-again", !!predictedLetter && !isCorrect);
          alphabetPredictionEl.textContent = isCorrect
            ? current.letter === "Z"
              ? "Correct: Z (movement recognized)."
              : `Correct: ${current.letter} (${Math.round(predictedConfidence * 100)}%).`
            : current.letter === "Z"
              ? zTrace?.complete
                ? "Z movement recognized."
                : "Touch the four numbered points with your index fingertip, in order."
            : predictedLetter
              ? `Estimate: ${predictedLetter} (${Math.round(predictedConfidence * 100)}%). Try ${current.letter} again.`
              : "Waiting for a clear, steady handshape...";
        }
        else if (phase === "done") signEl.textContent = current.label.toUpperCase() + " detected!";
        else if (current.type === "taps" && phase === "shapeReady") signEl.textContent = "W confirmed!";
        else signEl.textContent = "";
        if (current.type !== "letter") alphabetPredictionEl.textContent = "";

        renderSteps();
      }
      rafId = requestAnimationFrame(loop);
    }
