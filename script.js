/* global gsap, ScrollTrigger */

document.addEventListener("DOMContentLoaded", () => {
  const body = document.body;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canAnimate = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined" && !reducedMotion;
  const scrollBehavior = reducedMotion ? "auto" : "smooth";
  let soundEnabled = false;
  let audioContext;
  let letterOpened = false;

  body.classList.add("is-loading");

  // Generate the stars in code so no image download is needed for the sky.
  document.querySelectorAll(".stars").forEach((layer) => {
    const count = layer.classList.contains("stars--far") ? 34 : 17;
    for (let index = 0; index < count; index += 1) {
      const star = document.createElement("i");
      star.style.cssText = `--x:${Math.random() * 100}%;--y:${Math.random() * 100}%;--s:${(Math.random() * 1.45 + .35).toFixed(2)}px;--d:${(Math.random() * 3 + 2.5).toFixed(2)}s;`;
      layer.appendChild(star);
    }
  });

  const starStyles = document.createElement("style");
  starStyles.textContent = ".stars i{position:absolute;left:var(--x);top:var(--y);width:var(--s);height:var(--s);border-radius:50%;background:#fff;box-shadow:0 0 5px rgba(255,255,255,.7);animation:twinkle var(--d) ease-in-out infinite alternate}@keyframes twinkle{to{opacity:.22;transform:scale(.65)}}";
  document.head.appendChild(starStyles);

  // A restrained pointer light is only enabled where a fine pointer exists.
  const cursorGlow = document.querySelector(".cursor-glow");
  if (window.matchMedia("(pointer: fine)").matches && cursorGlow) {
    window.addEventListener("pointermove", (event) => {
      cursorGlow.style.left = `${event.clientX}px`;
      cursorGlow.style.top = `${event.clientY}px`;
    }, { passive: true });
  }

  // Web Audio creates light feedback without requiring or autoplaying an audio file.
  const getAudioContext = () => {
    if (!audioContext) {
      const AudioEngine = window.AudioContext || window.webkitAudioContext;
      if (!AudioEngine) return null;
      audioContext = new AudioEngine();
    }
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  };

  const tone = (frequency, duration, volume, offset = 0, type = "sine") => {
    const context = getAudioContext();
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + offset;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + .02);
  };

  const paperSound = () => {
    const context = getAudioContext();
    if (!context) return;
    const seconds = .24;
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    filter.Q.value = .7;
    gain.gain.setValueAtTime(.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.025, context.currentTime + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + seconds);
    source.buffer = buffer;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
  };

  const playSfx = (name) => {
    if (!soundEnabled) return;
    if (name === "open") {
      paperSound();
      tone(523.25, .28, .025, .06, "sine");
      tone(783.99, .42, .018, .16, "sine");
    } else if (name === "tap") {
      tone(620, .11, .018, 0, "triangle");
    } else if (name === "enabled") {
      tone(523.25, .14, .024, 0, "sine");
      tone(783.99, .22, .018, .11, "sine");
    }
  };

  const soundButton = document.querySelector(".sound-control");
  const soundLabel = document.querySelector(".sound-control__label");
  soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundButton.classList.toggle("is-enabled", soundEnabled);
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.setAttribute("aria-label", soundEnabled ? "Disable subtle interaction sounds" : "Enable subtle interaction sounds");
    soundLabel.textContent = soundEnabled ? "Sound on" : "Sound off";
    if (soundEnabled) playSfx("enabled");
  });

  // Smooth internal navigation remains respectful of reduced-motion preferences.
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      playSfx("tap");
      target.scrollIntoView({ behavior: scrollBehavior, block: "start" });
    });
  });

  let heroTimeline;
  const animateLetterText = () => {
    if (!canAnimate) return;
    gsap.to(".letter__fold", { rotateX: -178, duration: 1.15, ease: "power2.inOut", delay: .72 });
    document.querySelectorAll(".letter__content p").forEach((paragraph) => {
      gsap.from(paragraph, {
        y: 18,
        autoAlpha: 0,
        duration: .72,
        ease: "power3.out",
        scrollTrigger: { trigger: paragraph, start: "top 88%", once: true }
      });
    });
  };

  if (canAnimate) {
    gsap.registerPlugin(ScrollTrigger);

    heroTimeline = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
    heroTimeline
      .from(".hero__eyebrow", { y: 14, autoAlpha: 0, duration: .62 })
      .from(".hero h1", { y: 44, autoAlpha: 0, duration: 1.16 }, "-=.25")
      .from(".hero__date", { y: 18, autoAlpha: 0, duration: .62 }, "-=.63")
      .from(".hero__quote", { y: 20, autoAlpha: 0, duration: .75 }, "-=.32")
      .from(".hero .button", { y: 18, scale: .96, autoAlpha: 0, duration: .6 }, "-=.36")
      .from(".scroll-cue", { autoAlpha: 0, duration: .45 }, "-=.14");

    gsap.to(".hero .stars--far", { yPercent: 7, ease: "none", scrollTrigger: { trigger: ".hero", scrub: 1.5 } });
    gsap.to(".hero .stars--near", { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".hero", scrub: 1.5 } });

    gsap.from(".section-intro:not(.section-intro--center)", {
      y: 28, autoAlpha: 0, duration: .9, ease: "power3.out",
      scrollTrigger: { trigger: ".letter-section", start: "top 72%", once: true }
    });
    gsap.from(".letter-stage", {
      y: 32, scale: .975, autoAlpha: 0, duration: 1.05, ease: "power3.out",
      scrollTrigger: { trigger: ".letter-stage", start: "top 76%", once: true }
    });
    gsap.from(".day-line", {
      y: 46, autoAlpha: 0, duration: .95, stagger: .18, ease: "power3.out",
      scrollTrigger: { trigger: ".our-day", start: "top 68%", once: true }
    });
    gsap.from(".section-intro--center", {
      y: 25, autoAlpha: 0, duration: .85, ease: "power3.out",
      scrollTrigger: { trigger: ".memories", start: "top 72%", once: true }
    });
    gsap.from(".timeline__item", {
      x: (index) => (index % 2 ? 22 : -22), autoAlpha: 0, duration: .68, stagger: .16, ease: "power3.out",
      scrollTrigger: { trigger: ".timeline", start: "top 75%", once: true }
    });
    gsap.from(".promise > :not(.promise__halo)", {
      y: 28, autoAlpha: 0, duration: .9, stagger: .17, ease: "power3.out",
      scrollTrigger: { trigger: ".promise", start: "top 68%", once: true }
    });
    gsap.from(".final__content > *", {
      y: 24, autoAlpha: 0, duration: .72, stagger: .14, ease: "power3.out",
      scrollTrigger: { trigger: ".final", start: "top 70%", once: true }
    });
    gsap.to(".final .stars--far", { yPercent: 9, ease: "none", scrollTrigger: { trigger: ".final", scrub: 1.5 } });
  }

  const letterSection = document.querySelector(".letter-section");
  const envelope = document.querySelector(".envelope");
  const letter = document.querySelector(".letter");
  const openEnvelope = () => {
    if (letterOpened) return;
    letterOpened = true;
    envelope.disabled = true;
    envelope.setAttribute("aria-expanded", "true");
    envelope.setAttribute("aria-label", "Your birthday letter is open");
    letterSection.classList.add("is-open");
    body.classList.add("is-letter-open");
    playSfx("open");
    animateLetterText();
    window.setTimeout(() => {
      if (canAnimate) ScrollTrigger.refresh();
      letter.scrollIntoView({ behavior: scrollBehavior, block: "start" });
    }, reducedMotion ? 10 : 1050);
  };
  envelope.addEventListener("click", openEnvelope);

  // A single shooting star returns at an irregular, unhurried rhythm.
  const shootingStar = document.querySelector(".shooting-star");
  const shoot = () => {
    if (!shootingStar || !canAnimate) return;
    gsap.set(shootingStar, { left: "-22%", top: `${10 + Math.random() * 26}%`, opacity: 0 });
    gsap.timeline()
      .to(shootingStar, { opacity: 1, duration: .13 })
      .to(shootingStar, { left: "105%", duration: 1.05, ease: "power2.in" })
      .to(shootingStar, { opacity: 0, duration: .24 }, "-=.28");
    window.setTimeout(shoot, 10000 + Math.random() * 5000);
  };

  const launchConfetti = () => {
    const container = document.querySelector(".confetti");
    if (!container || container.dataset.launched || !canAnimate) return;
    container.dataset.launched = "true";
    for (let index = 0; index < 44; index += 1) {
      const piece = document.createElement("i");
      piece.style.left = `${8 + Math.random() * 84}%`;
      piece.style.background = Math.random() > .45 ? "#d4af37" : "#fafafa";
      piece.style.transform = `rotate(${Math.random() * 180}deg)`;
      container.appendChild(piece);
      gsap.to(piece, { y: window.innerHeight * (.64 + Math.random() * .42), x: (Math.random() - .5) * 150, rotation: `+=${Math.random() * 560 - 280}`, opacity: 1, duration: .25, delay: Math.random() * .48, ease: "power1.out" });
      gsap.to(piece, { opacity: 0, duration: .45, delay: 2.35 + Math.random(), ease: "power1.in" });
    }
  };
  if (canAnimate) {
    ScrollTrigger.create({
      trigger: ".final",
      start: "top 65%",
      once: true,
      onEnter: () => window.setTimeout(launchConfetti, 3000)
    });
  }

  // Music remains entirely local and voluntary.
  const audio = document.querySelector("#birthday-audio");
  const upload = document.querySelector("#audio-upload");
  const toggle = document.querySelector(".music-control__toggle");
  const musicControl = document.querySelector(".music-control");
  const musicLabel = document.querySelector(".music-control__label");
  upload.addEventListener("change", () => {
    const [file] = upload.files;
    if (!file) return;
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(file);
    toggle.disabled = false;
    musicLabel.textContent = "Play music";
    playSfx("tap");
  });
  toggle.addEventListener("click", async () => {
    if (audio.paused) {
      try { await audio.play(); } catch (error) { musicLabel.textContent = "Try again"; return; }
      musicControl.classList.add("is-playing");
      toggle.setAttribute("aria-label", "Pause selected music");
      musicLabel.textContent = "Pause music";
    } else {
      audio.pause();
      musicControl.classList.remove("is-playing");
      toggle.setAttribute("aria-label", "Play selected music");
      musicLabel.textContent = "Play music";
    }
    playSfx("tap");
  });
  audio.addEventListener("ended", () => {
    musicControl.classList.remove("is-playing");
    musicLabel.textContent = "Play music";
  });

  // Fade away the launch screen after the document or a short fallback delay.
  const loader = document.querySelector(".loader");
  let loadingFinished = false;
  const finishLoading = () => {
    if (loadingFinished) return;
    loadingFinished = true;
    body.classList.remove("is-loading");
    body.classList.add("is-ready");
    if (canAnimate) {
      gsap.to(loader, {
        autoAlpha: 0,
        scale: 1.025,
        duration: .58,
        ease: "power2.inOut",
        onComplete: () => loader.remove()
      });
      heroTimeline.play();
      window.setTimeout(shoot, 4500);
    } else {
      loader.remove();
    }
  };
  window.addEventListener("load", () => window.setTimeout(finishLoading, 420), { once: true });
  window.setTimeout(finishLoading, 1850);
});
