(() => {
  'use strict';

  /* ========================================================================
     Configuration & Pose Mode Metadata
     ======================================================================== */
  const CONFIG = {
    API_ENDPOINT: '/api/generatePoster',
    INSTRUCTIONS_DURATION_MS: 3000,
    COUNTDOWN_START: 5,
    AUTO_RESET_SECONDS: 30,
    ERROR_RESET_SECONDS: 5,
    MAX_CAPTURE_WIDTH: 1280,
    JPEG_QUALITY: 0.88,
    REQUEST_TIMEOUT_MS: 115000,
  };

  const POSE_MODES = {
    'trio-bandits': {
      label: 'Wet Bandits Holding the Kid',
      overlay: 'overlays/trio-bandits.svg',
      coach: 'Two sneaky bandits on the sides, shocked hands-on-cheeks in the middle!',
    },
    'group-family': {
      label: 'Family Group Shot with Buzz & Siblings',
      overlay: 'overlays/group-family.svg',
      coach: 'Front person cross arms & scowl — everyone else crowd in with funny faces!',
    },
    'split-bandits': {
      label: 'Wet Bandits Before & After',
      overlay: 'overlays/split-bandits.svg',
      coach: 'Stand close in the center and give us your best sneaky bandit smirk!',
    },
    'solo-scream': {
      label: 'Classic Solo Scream',
      overlay: 'overlays/solo-scream.svg',
      coach: 'Hands on your cheeks, eyes wide open, and give us your biggest scream!',
    },
  };

  const LOADING_MESSAGES = [
    'Setting the booby traps…',
    'Toasting the beanie…',
    'Heating up the doorknob…',
    'Scattering the Micro Machines…',
    'Checking the passport count…',
    'Fluffing the pillow feathers…',
    'Printing your movie poster…',
  ];

  /* ========================================================================
     DOM References
     ======================================================================== */
  const dom = {
    kiosk: document.getElementById('kiosk'),
    webcam: document.getElementById('webcam'),
    snowCanvas: document.getElementById('snowCanvas'),
    captureFlash: document.getElementById('captureFlash'),
    captureCanvas: document.getElementById('captureCanvas'),

    screens: {
      SCREEN_1: document.getElementById('SCREEN_1'),
      SCREEN_2: document.getElementById('SCREEN_2'),
      SCREEN_3: document.getElementById('SCREEN_3'),
      SCREEN_4: document.getElementById('SCREEN_4'),
      SCREEN_5: document.getElementById('SCREEN_5'),
      SCREEN_6: document.getElementById('SCREEN_6'),
      SCREEN_ERROR: document.getElementById('SCREEN_ERROR'),
    },

    startBtn: document.getElementById('startBtn'),
    cameraStatus: document.getElementById('cameraStatus'),
    cameraStatusText: document.getElementById('cameraStatusText'),
    retryCameraBtn: document.getElementById('retryCameraBtn'),

    instructionsProgress: document.getElementById('instructionsProgress'),
    instructionsTimer: document.getElementById('instructionsTimer'),

    poseCards: Array.from(document.querySelectorAll('.pose-card')),
    backToStartBtn: document.getElementById('backToStartBtn'),

    poseOverlay: document.getElementById('poseOverlay'),
    captureModeLabel: document.getElementById('captureModeLabel'),
    captureCoachText: document.getElementById('captureCoachText'),
    countdownNumber: document.getElementById('countdownNumber'),
    countdownSub: document.getElementById('countdownSub'),
    cancelCaptureBtn: document.getElementById('cancelCaptureBtn'),

    loadingPreviewImg: document.getElementById('loadingPreviewImg'),
    loadingMessage: document.getElementById('loadingMessage'),

    finalPosterImg: document.getElementById('finalPosterImg'),
    qrcode: document.getElementById('qrcode'),
    doneBtn: document.getElementById('doneBtn'),
    resetSeconds: document.getElementById('resetSeconds'),
    resetProgress: document.getElementById('resetProgress'),

    errorMessage: document.getElementById('errorMessage'),
    errorRetryBtn: document.getElementById('errorRetryBtn'),
    errorSeconds: document.getElementById('errorSeconds'),
  };

  /* ========================================================================
     State & Active Timer Handles
     ======================================================================== */
  const state = {
    currentScreen: 'SCREEN_1',
    selectedPose: 'trio-bandits',
    webcamReady: false,
    mediaStream: null,
    isDemoFallback: new URLSearchParams(window.location.search).get('demo') === '1',

    // Cleanly tracked timers & abort controller so transitions never leak
    timers: new Set(),
    intervals: new Set(),
    rafIds: new Set(),
    activeAbortController: null,
    audioCtx: null,
  };

  function setManagedTimeout(fn, delay) {
    const id = window.setTimeout(() => {
      state.timers.delete(id);
      fn();
    }, delay);
    state.timers.add(id);
    return id;
  }

  function setManagedInterval(fn, interval) {
    const id = window.setInterval(fn, interval);
    state.intervals.add(id);
    return id;
  }

  function clearAllFlowTimers() {
    for (const id of state.timers) window.clearTimeout(id);
    state.timers.clear();

    for (const id of state.intervals) window.clearInterval(id);
    state.intervals.clear();

    for (const id of state.rafIds) window.cancelAnimationFrame(id);
    state.rafIds.clear();

    if (state.activeAbortController) {
      state.activeAbortController.abort();
      state.activeAbortController = null;
    }
  }

  /* ========================================================================
     Web Audio API Synthesizer (Zero External Audio Asset Dependencies)
     ======================================================================== */
  function ensureAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!state.audioCtx) {
      state.audioCtx = new AudioCtx();
    }
    if (state.audioCtx.state === 'suspended') {
      state.audioCtx.resume().catch(() => {});
    }
    return state.audioCtx;
  }

  function playCountdownBeep(count) {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Rising festive pitch on the final countdown beat
    const freq = count === 1 ? 1046.5 : count === 2 ? 784 : 659.25;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.24);
  }

  function playShutterSound() {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Short crisp white-noise burst simulating a mechanical DSLR shutter click
    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.028));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, now);
    filter.Q.setValueAtTime(1.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.45, now);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2. Subtle high metallic snap
    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snapOsc.type = 'triangle';
    snapOsc.frequency.setValueAtTime(1400, now);
    snapOsc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
    snapGain.gain.setValueAtTime(0.18, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    snapOsc.connect(snapGain);
    snapGain.connect(ctx.destination);
    snapOsc.start(now);
    snapOsc.stop(now + 0.07);
  }

  function playRevealChime() {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    const base = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = base + idx * 0.075;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  /* ========================================================================
     Webcam Initialization & Un-Mirrored Capture
     ======================================================================== */
  async function initWebcam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      state.webcamReady = false;
      showCameraStatus('Camera API requires HTTPS or localhost.');
      return false;
    }

    try {
      if (state.mediaStream) {
        state.mediaStream.getTracks().forEach((t) => t.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      state.mediaStream = stream;
      dom.webcam.srcObject = stream;
      await dom.webcam.play();

      state.webcamReady = true;
      hideCameraStatus();
      return true;
    } catch (err) {
      state.webcamReady = false;
      const reason =
        err && err.name === 'NotAllowedError'
          ? 'Camera permission blocked — allow webcam access to start.'
          : 'No webcam detected — connect a camera and tap Retry.';
      showCameraStatus(reason);
      return false;
    }
  }

  function showCameraStatus(message) {
    if (state.isDemoFallback) {
      dom.cameraStatus.classList.add('is-hidden');
      return;
    }
    dom.cameraStatusText.textContent = message;
    dom.cameraStatus.classList.remove('is-hidden');
  }

  function hideCameraStatus() {
    dom.cameraStatus.classList.add('is-hidden');
  }

  /**
   * Draws the current live webcam frame onto a hidden canvas UN-MIRRORED
   * (normal orientation) scaled to max width 1280px and returns JPEG data URL.
   */
  function captureUnmirroredFrame() {
    const canvas = dom.captureCanvas;
    const ctx = canvas.getContext('2d');

    if (state.webcamReady && dom.webcam.videoWidth > 0 && dom.webcam.videoHeight > 0) {
      const srcW = dom.webcam.videoWidth;
      const srcH = dom.webcam.videoHeight;
      const scale = Math.min(1, CONFIG.MAX_CAPTURE_WIDTH / srcW);

      canvas.width = Math.round(srcW * scale);
      canvas.height = Math.round(srcH * scale);

      // Draw directly without scaleX(-1) so the captured photo is un-mirrored
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(dom.webcam, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      return canvas.toDataURL('image/jpeg', CONFIG.JPEG_QUALITY);
    }

    // Optional explicit ?demo=1 fallback for headless/no-webcam UI testing
    if (state.isDemoFallback) {
      canvas.width = 960;
      canvas.height = 720;
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#1e3a8a');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText("DEMO SNAPSHOT — MATT'S 55TH", canvas.width / 2, canvas.height / 2);
      return canvas.toDataURL('image/jpeg', CONFIG.JPEG_QUALITY);
    }

    throw new Error('Webcam is not ready. Please check the camera connection and try again.');
  }

  /* ========================================================================
     Screen State Machine (SCREEN_1 through SCREEN_6 + SCREEN_ERROR)
     ======================================================================== */
  function showScreen(screenId) {
    state.currentScreen = screenId;
    dom.kiosk.dataset.screen = screenId;

    Object.entries(dom.screens).forEach(([id, el]) => {
      if (!el) return;
      el.classList.toggle('is-active', id === screenId);
    });

    resumeSnow();
  }

  function goToScreen1() {
    clearAllFlowTimers();
    showScreen('SCREEN_1');
  }

  function goToScreen2() {
    clearAllFlowTimers();
    ensureAudioContext();
    showScreen('SCREEN_2');

    const startTime = performance.now();
    const totalMs = CONFIG.INSTRUCTIONS_DURATION_MS;
    dom.instructionsProgress.style.transform = 'scaleX(1)';
    dom.instructionsTimer.textContent = String(Math.ceil(totalMs / 1000));

    function tick(now) {
      if (state.currentScreen !== 'SCREEN_2') return;
      const elapsed = now - startTime;
      const remaining = Math.max(0, totalMs - elapsed);
      const ratio = remaining / totalMs;
      dom.instructionsProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
      dom.instructionsTimer.textContent = String(Math.max(1, Math.ceil(remaining / 1000)));

      if (remaining > 0) {
        const rafId = window.requestAnimationFrame(tick);
        state.rafIds.add(rafId);
      }
    }

    const initialRaf = window.requestAnimationFrame(tick);
    state.rafIds.add(initialRaf);

    setManagedTimeout(() => {
      if (state.currentScreen === 'SCREEN_2') {
        goToScreen3();
      }
    }, totalMs);
  }

  function goToScreen3() {
    clearAllFlowTimers();
    showScreen('SCREEN_3');
  }

  function goToScreen4(poseMode) {
    if (!POSE_MODES[poseMode]) return;

    clearAllFlowTimers();
    ensureAudioContext();
    state.selectedPose = poseMode;

    const meta = POSE_MODES[poseMode];
    dom.poseOverlay.src = meta.overlay;
    dom.captureModeLabel.textContent = meta.label;
    dom.captureCoachText.textContent = meta.coach;

    showScreen('SCREEN_4');

    let remaining = CONFIG.COUNTDOWN_START;

    const renderTick = (num) => {
      dom.countdownNumber.textContent = String(num);
      // Retrigger pop animation
      dom.countdownNumber.style.animation = 'none';
      void dom.countdownNumber.offsetWidth;
      dom.countdownNumber.style.animation = '';

      dom.countdownSub.textContent =
        num >= 4 ? 'STRIKE YOUR POSE!' : num >= 2 ? 'HOLD IT RIGHT THERE!' : 'FREEZE! 📸';

      playCountdownBeep(num);
    };

    renderTick(remaining);

    setManagedInterval(() => {
      if (state.currentScreen !== 'SCREEN_4') return;
      remaining -= 1;

      if (remaining >= 1) {
        renderTick(remaining);
      } else {
        clearAllFlowTimers();
        triggerFlashAndCapture();
      }
    }, 1000);
  }

  function triggerFlashAndCapture() {
    playShutterSound();

    // Trigger white camera flash overlay
    dom.captureFlash.classList.remove('is-flashing');
    void dom.captureFlash.offsetWidth;
    dom.captureFlash.classList.add('is-flashing');

    let imageBase64;
    try {
      imageBase64 = captureUnmirroredFrame();
    } catch (err) {
      goToErrorScreen(err.message || 'Could not capture photo from webcam.');
      return;
    }

    // Brief beat so the flash registers before entering Screen 5
    setManagedTimeout(() => {
      goToScreen5(imageBase64, state.selectedPose);
    }, 240);
  }

  async function goToScreen5(imageBase64, poseMode) {
    clearAllFlowTimers();
    dom.loadingPreviewImg.src = imageBase64;

    let msgIndex = 0;
    dom.loadingMessage.textContent = LOADING_MESSAGES[msgIndex];
    showScreen('SCREEN_5');

    setManagedInterval(() => {
      msgIndex = (msgIndex + 1) % LOADING_MESSAGES.length;
      dom.loadingMessage.textContent = LOADING_MESSAGES[msgIndex];
    }, 2600);

    const controller = new AbortController();
    state.activeAbortController = controller;

    const timeoutId = setManagedTimeout(() => {
      controller.abort();
    }, CONFIG.REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(CONFIG.API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64,
          poseMode,
        }),
        signal: controller.signal,
      });

      window.clearTimeout(timeoutId);
      state.timers.delete(timeoutId);

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok || !payload || !payload.success) {
        const serverMsg =
          (payload && payload.error) ||
          `Studio server returned status ${response.status}.`;
        throw new Error(serverMsg);
      }

      if (state.currentScreen !== 'SCREEN_5') {
        return; // Guest cancelled via Escape while request was in flight
      }

      goToScreen6(payload);
    } catch (err) {
      if (state.currentScreen !== 'SCREEN_5') {
        return; // User intentionally cancelled
      }

      const friendly =
        err && err.name === 'AbortError'
          ? 'The movie studio took a little too long! Let’s try another quick pose.'
          : (err && err.message) || 'Could not reach the poster studio. Please try again!';

      goToErrorScreen(friendly);
    }
  }

  function renderQrCode(targetUrl) {
    dom.qrcode.innerHTML = '';

    if (typeof window.QRCode === 'function' && targetUrl) {
      new window.QRCode(dom.qrcode, {
        text: targetUrl,
        width: 240,
        height: 240,
        colorDark: '#0f172a',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel ? window.QRCode.CorrectLevel.M : 0,
      });
    } else {
      dom.qrcode.textContent = targetUrl || 'QR unavailable';
    }
  }

  function goToScreen6(result) {
    clearAllFlowTimers();

    const posterSrc = result.imageBase64 || result.posterUrl || '';
    const qrTarget = result.downloadUrl || result.posterUrl || '';

    dom.finalPosterImg.src = posterSrc;
    renderQrCode(qrTarget);

    showScreen('SCREEN_6');
    playRevealChime();

    const totalMs = CONFIG.AUTO_RESET_SECONDS * 1000;
    const startTime = performance.now();

    dom.resetSeconds.textContent = String(CONFIG.AUTO_RESET_SECONDS);
    dom.resetProgress.style.transform = 'scaleX(1)';

    function tick(now) {
      if (state.currentScreen !== 'SCREEN_6') return;
      const elapsed = now - startTime;
      const remaining = Math.max(0, totalMs - elapsed);
      const ratio = remaining / totalMs;
      dom.resetProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
      dom.resetSeconds.textContent = String(Math.ceil(remaining / 1000));

      if (remaining > 0) {
        const rafId = window.requestAnimationFrame(tick);
        state.rafIds.add(rafId);
      }
    }

    const rafId = window.requestAnimationFrame(tick);
    state.rafIds.add(rafId);

    setManagedTimeout(() => {
      if (state.currentScreen === 'SCREEN_6') {
        goToScreen1();
      }
    }, totalMs);
  }

  function goToErrorScreen(message) {
    clearAllFlowTimers();
    dom.errorMessage.textContent =
      message || 'Something went sideways in the editing room. Let’s try again!';

    let remaining = CONFIG.ERROR_RESET_SECONDS;
    dom.errorSeconds.textContent = String(remaining);
    showScreen('SCREEN_ERROR');

    setManagedInterval(() => {
      if (state.currentScreen !== 'SCREEN_ERROR') return;
      remaining -= 1;
      dom.errorSeconds.textContent = String(Math.max(0, remaining));
      if (remaining <= 0) {
        goToScreen1();
      }
    }, 1000);
  }

  /* ========================================================================
     Ambient Falling Snow Particle Loop
     ======================================================================== */
  function startSnowAnimation() {
    const canvas = dom.snowCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flakeCount = 72;
    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 3.2,
      speedY: 0.45 + Math.random() * 1.15,
      drift: (Math.random() - 0.5) * 0.5,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.3 + Math.random() * 0.55,
    }));

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    let running = false;

    function shouldPause() {
      return document.hidden || state.currentScreen === 'SCREEN_4';
    }

    function drawSnow() {
      if (shouldPause()) {
        ctx.clearRect(0, 0, width, height);
        running = false;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.y += f.speedY;
        f.phase += 0.015;
        f.x += f.drift + Math.sin(f.phase) * 0.35;

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x < -8) f.x = width + 8;
        if (f.x > width + 8) f.x = -8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 253, 245, ${f.alpha})`;
        ctx.fill();
      }

      window.requestAnimationFrame(drawSnow);
    }

    // Restart the loop whenever it was paused and conditions allow it again.
    resumeSnow = () => {
      if (running || shouldPause()) return;
      running = true;
      window.requestAnimationFrame(drawSnow);
    };

    document.addEventListener('visibilitychange', resumeSnow);
    resumeSnow();
  }

  let resumeSnow = () => {};

  /* ========================================================================
     Click / Touch & Keyboard Controls
     ======================================================================== */
  function bindEvents() {
    // Screen 1: Tap anywhere on Ready Screen (or CTA button) to start
    dom.screens.SCREEN_1.addEventListener('click', (e) => {
      if (e.target.closest('#retryCameraBtn')) return;
      goToScreen2();
    });

    dom.retryCameraBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      initWebcam();
    });

    // Screen 2: Tap anywhere to skip instructions
    dom.screens.SCREEN_2.addEventListener('click', () => {
      if (state.currentScreen === 'SCREEN_2') {
        goToScreen3();
      }
    });

    // Screen 3: Choose Pose Mode cards
    dom.poseCards.forEach((card) => {
      card.addEventListener('click', () => {
        if (state.currentScreen !== 'SCREEN_3') return;
        const pose = card.dataset.pose;
        goToScreen4(pose);
      });
    });

    dom.backToStartBtn.addEventListener('click', () => {
      goToScreen1();
    });

    // Screen 4: Cancel capture
    dom.cancelCaptureBtn.addEventListener('click', () => {
      goToScreen3();
    });

    // Screen 6: Done / Take Another Photo
    dom.doneBtn.addEventListener('click', () => {
      goToScreen1();
    });

    // Error Screen: Immediate Retry
    dom.errorRetryBtn.addEventListener('click', () => {
      goToScreen1();
    });

    // Global Keyboard Shortcuts (Enter, 1, 2, 3, Escape)
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;

      const key = e.key;

      if (key === 'Escape') {
        e.preventDefault();
        goToScreen1();
        return;
      }

      switch (state.currentScreen) {
        case 'SCREEN_1':
          if (key === 'Enter' || key === ' ') {
            e.preventDefault();
            goToScreen2();
          }
          break;

        case 'SCREEN_2':
          if (key === 'Enter' || key === ' ') {
            e.preventDefault();
            goToScreen3();
          }
          break;

        case 'SCREEN_3':
          if (key === '1') {
            e.preventDefault();
            goToScreen4('trio-bandits');
          } else if (key === '2') {
            e.preventDefault();
            goToScreen4('group-family');
          } else if (key === '3') {
            e.preventDefault();
            goToScreen4('split-bandits');
          } else if (key === '4') {
            e.preventDefault();
            goToScreen4('solo-scream');
          }
          break;

        case 'SCREEN_6':
        case 'SCREEN_ERROR':
          if (key === 'Enter' || key === ' ') {
            e.preventDefault();
            goToScreen1();
          }
          break;

        default:
          break;
      }
    });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  function init() {
    bindEvents();
    startSnowAnimation();
    initWebcam();
    showScreen('SCREEN_1');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
