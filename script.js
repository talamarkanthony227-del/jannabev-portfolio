'use strict';

const menuToggle = document.querySelector('.menu-toggle');
const primaryNav = document.querySelector('.primary-nav');
const navLinks = document.querySelectorAll('.primary-nav a');

function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open navigation menu');
  primaryNav.classList.remove('is-open');
}

menuToggle.addEventListener('click', () => {
  const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isExpanded));
  menuToggle.setAttribute('aria-label', isExpanded ? 'Open navigation menu' : 'Close navigation menu');
  primaryNav.classList.toggle('is-open', !isExpanded);
});

navLinks.forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuToggle.focus();
  }
});

const revealElements = document.querySelectorAll('.reveal');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if ('IntersectionObserver' in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('is-visible'));
}

document.querySelector('#current-year').textContent = String(new Date().getFullYear());

const soundtrackButton = document.querySelector('#soundtrack-toggle');
const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
const melodyNotes = [220, 261.63, 329.63, 261.63, 174.61, 220, 261.63, 220, 261.63, 329.63, 392, 329.63, 196, 246.94, 293.66, 246.94];
const chordRoots = [110, 87.31, 130.81, 98];
let soundtrackContext;
let soundtrackGain;
let soundtrackTimer;
let soundtrackStep = 0;

function playSoundtrackTone(frequency, duration, volume, waveform) {
  const oscillator = soundtrackContext.createOscillator();
  const envelope = soundtrackContext.createGain();
  const startTime = soundtrackContext.currentTime;

  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.exponentialRampToValueAtTime(volume, startTime + 0.035);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(envelope);
  envelope.connect(soundtrackGain);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function playSoundtrackStep() {
  const noteIndex = soundtrackStep % melodyNotes.length;
  playSoundtrackTone(melodyNotes[noteIndex], 0.46, 0.15, 'triangle');
  playSoundtrackTone(melodyNotes[noteIndex] * 2, 0.25, 0.035, 'sine');

  if (noteIndex % 4 === 0) {
    const chordRoot = chordRoots[noteIndex / 4];
    playSoundtrackTone(chordRoot, 1.8, 0.05, 'sine');
    playSoundtrackTone(chordRoot * 1.5, 1.5, 0.025, 'sine');
    playSoundtrackTone(chordRoot * 2, 1.2, 0.015, 'sine');
  }

  soundtrackStep = (noteIndex + 1) % melodyNotes.length;
}

function updateSoundtrackButton(isPlaying) {
  soundtrackButton.setAttribute('aria-pressed', String(isPlaying));
  soundtrackButton.classList.toggle('is-playing', isPlaying);
  soundtrackButton.querySelector('.soundtrack-state').textContent = isPlaying ? 'SOUND ON' : 'PLAY MUSIC';
  soundtrackButton.setAttribute('aria-label', isPlaying ? 'Turn off ambient soundtrack' : 'Play ambient soundtrack');
  soundtrackButton.title = isPlaying ? 'Turn off ambient soundtrack' : 'Play ambient soundtrack';
}

soundtrackButton.addEventListener('click', async () => {
  if (!AudioContextConstructor) {
    soundtrackButton.querySelector('.soundtrack-state').textContent = 'UNAVAILABLE';
    soundtrackButton.setAttribute('aria-label', 'Audio is unavailable in this browser');
    return;
  }

  if (!soundtrackContext) {
    soundtrackContext = new AudioContextConstructor();
    soundtrackGain = soundtrackContext.createGain();
    soundtrackGain.gain.value = 0;
    soundtrackGain.connect(soundtrackContext.destination);
  }

  if (soundtrackButton.getAttribute('aria-pressed') === 'true') {
    window.clearInterval(soundtrackTimer);
    soundtrackGain.gain.setTargetAtTime(0, soundtrackContext.currentTime, 0.12);
    updateSoundtrackButton(false);
    window.setTimeout(() => {
      if (soundtrackButton.getAttribute('aria-pressed') === 'false') soundtrackContext.suspend();
    }, 700);
    return;
  }

  await soundtrackContext.resume();
  soundtrackGain.gain.setTargetAtTime(0.68, soundtrackContext.currentTime, 0.16);
  playSoundtrackStep();
  soundtrackTimer = window.setInterval(playSoundtrackStep, 480);
  updateSoundtrackButton(true);
});

document.querySelector('#contact-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const status = document.querySelector('#form-status');

  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const name = String(formData.get('name')).trim();
  const email = String(formData.get('email')).trim();
  const message = String(formData.get('message')).trim();
  const subject = `Portfolio inquiry from ${name}`;
  const body = `Hello Jannabev,\n\n${message}\n\nFrom: ${name}\nEmail: ${email}`;
  const gmailDraft = new URL('https://mail.google.com/mail/');
  gmailDraft.searchParams.set('view', 'cm');
  gmailDraft.searchParams.set('fs', '1');
  gmailDraft.searchParams.set('to', 'janacoguimbal@gmail.com');
  gmailDraft.searchParams.set('su', subject);
  gmailDraft.searchParams.set('body', body);

  status.textContent = 'Opening a pre-filled Gmail draft. Sign in if prompted.';
  window.location.assign(gmailDraft.toString());
});
