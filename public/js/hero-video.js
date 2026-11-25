/**
 * Balaji Mobile - Hero 3D Video Showcase & Real-Time Chroma Key Engine
 * Lightweight, GPU-friendly, pauses when out of view, supports prefers-reduced-motion.
 */

(function initHeroVideo() {
  const video = document.getElementById('hero-source-video');
  const canvas = document.getElementById('hero-chroma-canvas');
  const btnPlay = document.getElementById('btn-video-play');
  const btnKey = document.getElementById('btn-video-key');
  const playIcon = document.getElementById('play-icon');

  if (!video || !canvas) return;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  let isChromaActive = true;
  let isPlaying = true;
  let isVisible = true;
  let animFrameId = null;

  // Set internal canvas resolution (optimized 720x405 for crisp retina @ 60fps)
  const CANVAS_WIDTH = 720;
  const CANVAS_HEIGHT = 405;
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  function renderFrame() {
    if (!isVisible || !isPlaying) return;

    if (video.readyState >= 2) {
      if (isChromaActive) {
        ctx.drawImage(video, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        const imgData = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        const d = imgData.data;
        const len = d.length;

        // Optimized Green Screen Chroma Key (Algorithm A: Preserves inner UI greens)
        for (let i = 0; i < len; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const maxRB = r > b ? r : b;

          if (g > 150 && g > maxRB * 1.45 && (g - maxRB) > 55) {
            const diff = g - maxRB;
            if (diff > 80) {
              d[i + 3] = 0; // Transparent
            } else {
              d[i + 3] = Math.max(0, 255 - ((diff - 55) * 10.2));
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
    }

    animFrameId = requestAnimationFrame(renderFrame);
  }

  function startPlayback() {
    video.play().then(() => {
      isPlaying = true;
      if (playIcon) playIcon.textContent = '⏸';
      if (!animFrameId) renderFrame();
    }).catch(() => {
      // Autoplay blocked: wait for first interaction
      isPlaying = false;
      if (playIcon) playIcon.textContent = '▶';
    });
  }

  function pausePlayback() {
    video.pause();
    isPlaying = false;
    if (playIcon) playIcon.textContent = '▶';
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
  }

  // Toggle Play / Pause
  if (btnPlay) {
    btnPlay.addEventListener('click', () => {
      if (isPlaying) {
        pausePlayback();
      } else {
        startPlayback();
      }
    });
  }

  // Toggle Chroma Key (Transparent vs Raw Green Screen)
  if (btnKey) {
    btnKey.addEventListener('click', () => {
      isChromaActive = !isChromaActive;
      if (isChromaActive) {
        btnKey.classList.add('is-active');
        btnKey.querySelector('.ctrl-text').textContent = '✨ Transparent';
        canvas.classList.remove('is-hidden');
        video.classList.remove('show-raw');
        if (isPlaying && !animFrameId) renderFrame();
      } else {
        btnKey.classList.remove('is-active');
        btnKey.querySelector('.ctrl-text').textContent = '🟩 Green Screen';
        canvas.classList.add('is-hidden');
        video.classList.add('show-raw');
        if (animFrameId) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
      }
    });
  }

  // IntersectionObserver: Pause when hero is scrolled out of view to save battery & CPU
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isVisible = entry.isIntersecting;
        if (isVisible && isPlaying && !animFrameId) {
          renderFrame();
        } else if (!isVisible && animFrameId) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
      });
    }, { threshold: 0.1 });
    observer.observe(canvas);
  }

  // Reduced motion preference
  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (mediaQuery.matches) {
    // Render single frame and pause
    video.currentTime = 1.0;
    setTimeout(() => {
      renderFrame();
      pausePlayback();
    }, 400);
  } else {
    // Start playback when video is ready
    video.addEventListener('canplay', () => {
      if (isPlaying && !animFrameId) {
        renderFrame();
      }
    }, { once: true });
    startPlayback();
  }
})();
