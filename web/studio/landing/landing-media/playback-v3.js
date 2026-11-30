(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const example = document.querySelector('.sample-display');
  const steps = [...document.querySelectorAll('[data-step]')];
  const panels = [...example.querySelectorAll('.example-panel')];
  const replay = document.querySelector('[data-replay]');
  const durations = [3800, 3200, 3600];
  const progress = [...example.querySelectorAll('.track-progress i')];
  let index = 0;
  let elapsed = 0;
  let started = 0;
  let frame = 0;
  let playing = false;
  let finished = false;
  let interacted = false;

  function press(buttons, active) {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button === active));
  }

  // Keep real words in reading order for screen readers and text selection.
  for (const panel of [panels[0], panels[2]]) {
    const line = panel.querySelector('p:nth-child(2)');
    const words = line.textContent.split(/\s+/);
    line.replaceChildren();
    words.forEach((word, i) => {
      if (i) line.append(' ');
      const span = document.createElement('span');
      span.textContent = word;
      line.append(span);
    });
  }
  const words = panels.map(panel => [...panel.querySelectorAll('p:nth-child(2) span')]);

  function selectStep(next) {
    index = next;
    elapsed = 0;
    example.dataset.example = String(next);
    example.dataset.narrated = String(playing);
    press(steps, steps[next]);
    panels.forEach((panel, i) => { panel.hidden = i !== next; });
  }
  function paint() {
    const fraction = Math.min(1, elapsed / durations[index]);
    progress.forEach((bar, i) => {
      bar.style.setProperty('--fill', i < index ? 1 : i === index ? fraction : 0);
    });
    const spoken = Math.ceil(Math.min(1, fraction * 1.45) * words[index].length);
    words[index].forEach((word, i) => word.classList.toggle('spoken', i < spoken));
  }
  function label() {
    replay.textContent = playing ? 'Ⅱ  Pause example' : finished ? '↻  Replay example' : elapsed > 0 || index > 0 ? '▷  Resume example' : '▷  Play example';
    example.dataset.playing = String(playing);
  }
  function pause() {
    if (!playing) return;
    elapsed = Math.min(durations[index], performance.now() - started);
    playing = false;
    cancelAnimationFrame(frame);
    paint();
    label();
  }
  function tick(now) {
    if (!playing) return;
    elapsed = now - started;
    if (elapsed >= durations[index]) {
      if (index === steps.length - 1) {
        elapsed = durations[index];
        playing = false;
        finished = true;
        paint();
        label();
        return;
      }
      selectStep(index + 1);
      started = now;
    }
    paint();
    frame = requestAnimationFrame(tick);
  }
  function play() {
    if (finished) { selectStep(0); finished = false; }
    playing = true;
    example.dataset.narrated = 'true';
    started = performance.now() - elapsed;
    label();
    frame = requestAnimationFrame(tick);
  }
  steps.forEach((button, i) => button.addEventListener('click', () => {
    interacted = true;
    pause();
    finished = false;
    selectStep(i);
    paint();
    label();
  }));
  replay.addEventListener('click', () => {
    interacted = true;
    if (playing) pause();
    else play();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) pause(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) { pause(); return; }
      if (entry.intersectionRatio >= .5 && !interacted && !reducedMotion.matches && !document.hidden) {
        interacted = true;
        play();
      }
    }, {threshold: [0, .5]}).observe(example);
  }
  paint();
  label();

  function transition(node, keyframes) {
    if (reducedMotion.matches || !node.animate) return;
    node.getAnimations().forEach(animation => animation.cancel());
    node.animate(keyframes, {duration: 280, easing: 'ease-out'});
  }
  const previews = {
    studio: ['Studio', './app.html'], body: ['Body map', './app.html#/explore'], care: ['Care', './app.html#/care']
  };
  const screens = [...document.querySelectorAll('[data-screen]')];
  const screen = document.querySelector('.product-render .screen');
  const screenLink = document.querySelector('#screen-link');
  for (const button of screens) button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const key = button.dataset.screen;
    const [label, url] = previews[key];
    press(screens, button);
    screen.src = './landing-media/screen-' + key + '.webp';
    screen.alt = 'Munde AI ' + label + ' screen on a graphite phone';
    screen.decode().then(() => {
      if (button.getAttribute('aria-pressed') === 'true') transition(screen, [{opacity: .35}, {opacity: 1}]);
    }).catch(() => {});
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
    if (button.getAttribute('aria-pressed') === 'true') return;
    press(languages, button);
    sample.lang = button.dataset.lang;
    sample.textContent = phrases[sample.lang];
    transition(sample, [{opacity: .45, transform: 'translateY(5px)'}, {opacity: 1, transform: 'none'}]);
  });

  for (const detail of document.querySelectorAll('.rows details')) {
    detail.addEventListener('toggle', () => {
      if (detail.open) transition(detail.querySelector('div'), [{opacity: .45, transform: 'translateY(-4px)'}, {opacity: 1, transform: 'none'}]);
    });
  }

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
