(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const example = document.querySelector('.sample-display');
  const steps = [...document.querySelectorAll('[data-step]')];
  const panels = [...example.querySelectorAll('.example-panel')];
  const replay = document.querySelector('[data-replay]');
  let timer;

  function press(buttons, active) {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button === active));
  }
  function setStep(index) {
    press(steps, steps[index]);
    example.dataset.example = String(index);
    panels.forEach((panel, i) => { panel.hidden = i !== index; });
  }
  function stop() {
    clearTimeout(timer);
    timer = undefined;
    replay.textContent = '▷  Play example';
  }
  function play(index) {
    setStep(index);
    if (index === steps.length - 1) { stop(); return; }
    replay.textContent = 'Ⅱ  Pause example';
    timer = setTimeout(() => play(index + 1), 2600);
  }
  steps.forEach((button, index) => button.addEventListener('click', () => { stop(); setStep(index); }));
  replay.addEventListener('click', () => { if (timer !== undefined) stop(); else play(0); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  const previews = {
    studio: ['Studio', './app.html'], body: ['Body map', './app.html#/explore'], care: ['Care', './app.html#/care']
  };
  const screens = [...document.querySelectorAll('[data-screen]')];
  const screen = document.querySelector('.product-render .screen');
  const screenLink = document.querySelector('#screen-link');
  for (const button of screens) button.addEventListener('click', () => {
    const key = button.dataset.screen;
    const [label, url] = previews[key];
    press(screens, button);
    screen.src = './landing-media/screen-' + key + '.webp';
    screen.alt = 'Munde AI ' + label + ' screen on a graphite phone';
    screenLink.href = url;
    screenLink.textContent = 'Open ' + label.toLowerCase() + ' ↗';
  });

  const phrases = {
    en: '“My shoulder feels stiff today. What should I pay attention to?”',
    hi: '“आज मेरा कंधा अकड़ा हुआ है। मुझे किन बातों पर ध्यान देना चाहिए?”',
    'hi-Latn': '“Aaj mera shoulder stiff lag raha hai. Mujhe kis baat par dhyaan dena chahiye?”'
  };
  const languages = [...document.querySelectorAll('[data-lang]')];
  const sample = document.querySelector('#language-sample');
  for (const button of languages) button.addEventListener('click', () => {
    press(languages, button);
    sample.lang = button.dataset.lang;
    sample.textContent = phrases[sample.lang];
  });

  for (const link of document.querySelectorAll('[data-live-talk]')) link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    try { sessionStorage.setItem('munde.liveTalkRequestedAt', String(Date.now())); } catch { /* Use the studio mic button. */ }
  });

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    }, {threshold: 0.12});
    for (const el of document.querySelectorAll('.walk-body,.product-render,.language-card,.story-grid,.table-photo')) observer.observe(el);
  }
})();
