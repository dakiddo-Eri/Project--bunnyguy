(() => {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const binder = $('#binder');
    let muted = false;

    let ctx;
    const RUSTLE_FILE = 'rustle.mp3';
    let fileOk = true;
    const rustleAudio = new Audio(RUSTLE_FILE);
    rustleAudio.preload = 'auto';
    rustleAudio.addEventListener('error', () => { fileOk = false; });

    function rustle() {
        if (muted) return;
        if (fileOk) {
            const a = rustleAudio.cloneNode();
            a.volume = 0.8;
            a.play().catch(() => { fileOk = false; synthRustle(); });
            return;
        }
        synthRustle();
    }

    function synthRustle() {
        try{
            ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
            const len = ctx.sampleRate * 0.28;
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                const env = Math.pow(1 - i / len, 2) * (0.5 + 0.5 * Math.sin(i / 90));
                d[i] = (Math.random() * 2 - 1) * env * 0.5;
            }
            const src = ctx.createBufferSource();
            const filter = ctx.createBiquadFilter();
            filter.type = 'highpass'; filter.frequency.value = 1000;
            src.buffer = buf; src.connect(filter); filter.connect(ctx.destination); src.start();
        } catch (e) { /*audio unavailbe, ignore */ }
    }

    /*flippy the pagey*/
    function show(id) {
        $$('.page').forEach(p => p.classList.toggle('active', p.id === id));
        $$('.tab').forEach(t => {
            const active = t.dataset.page === id;
            t.classList.toggle('active', active);
            if (active) t.setAttribute('aria-current', 'page');
            else t.removeAttribute('aria-current');
        });
        rustle()
    }
    $$('.tab').forEach(t => t.addEventListener('click', () => show(t.dataset.page)));
    const order = $$('.tab').map(t => t.dataset.page);
    $$('.ring').forEach((r, i) => r.addEventListener('click', () => {
        r.classList.remove('flip'); void r.offsetWidth; r.classList.add('flip');
        const cur = order.findIndex(id => $('#' + id).classList.contains('active'));
        show(order[(cur + 1) % order.length]);
    }));

    /*cool christmas card*/
    const card = $('#xmasCard'), front = $('.card-front', card);
    if (card && front) {
        front.tabIndex = 0;
        front.setAttribute('role', 'button');
        front.setAttribute('aria-label', 'Open the card');
        const openCard = () => { card.classList.add('open'); rustle(); };
        front.addEventListener('click', openCard);
        front.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openCard();
            }
        });
    }

    /*draggy stickty notes*/
    function makeDraggable(note) {
        let sx, sy, ox, oy;
        note.addEventListener('pointerdown', e => {
            if (document.body.classList.contains('stamping') || e.target.isContentEditable) return;
            note.setPointerCapture(e.pointerId);
            note.classList.add('dragging');
            sx = e.clientX; sy = e.clientY; ox = note.offsetLeft; oy = note.offsetTop;
        });
        note.addEventListener('pointermove', e => {
            if (!note.classList.contains('dragging')) return;
            const pg = note.parentElement;
            note.style.left = Math.max(0, Math.min(pg.clientWidth - note.offsetWidth, ox + e.clientX - sx)) + 'px';
            note.style.top = Math.max(0, Math.min(pg.scrollHeight - note.offsetHeight, oy + e.clientY - sy)) + 'px';
            note.style.bottom = 'auto';
        });
        const end = () => note.classList.remove('dragging');
        note.addEventListener('pointerup', end);
        note.addEventListener('pointercancel', end);
        note.addEventListener('dblclick', () => { note.contentEditable = "true"; note.focus(); });
        note.addEventListener('blur', () => { note.contentEditable = 'false'; });
    }
    $$('.note').forEach(makeDraggable);

    const colors = ['yellow', 'blue', 'pink', 'green'];
    let noteCount = 0;
  $('#newNote')?.addEventListener('click', () => {
    const page = $('.page.active');
    if (!page || page.id === 'cover') return;
    const n = document.createElement('div');
    n.className = 'note ' + colors[noteCount++ % colors.length];
    n.textContent = 'double-click to write';
    n.style.left = 40 + Math.random() * 40 + '%';
    n.style.top = 60 + 'px';
    n.style.transform = `rotate(${(Math.random() * 10 - 5).toFixed(1)}deg)`;
    page.appendChild(n);
    makeDraggable(n);
    rustle();
  });

  /*stamps*/
  let stampText = null;
  const off = $('#stampOff');
  function setStamp(text) {
    stampText = text;
    document.body.classList.toggle('stamping', !!text);
    if (off) off.hidden = !text;
    }
    $$('[data-text]').forEach(b => b.addEventListener('click', () => setStamp(b.dataset.text)));
    off?.addEventListener('click', () => setStamp(null));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setStamp(null); });
    binder.addEventListener('pointerdown', e => {
        if (!stampText) return;
        const page = e.target.closest('.page.active');
        if (!page) return;
        e.preventDefault();
        e.stopPropagation();
        const r = page.getBoundingClientRect();
        const s = document.createElement('div');
        s.className = 'stamp';
        s.textContent = stampText;
        s.style.left = e.clientX - r.left + page.scrollLeft + 'px';
        s.style.top = e.clientY - r.top + page.scrollTop + 'px';
        s.style.setProperty('--sr', (Math.random() * 28 - 14).toFixed(1) + 'deg');
        page.appendChild(s);
        if (!muted) thud();
    }, true);
    function thud() {
        try {
            ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.frequency.setValueAtTime(140, ctx.currentTime);
            o.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.12);
            g.gain.setValueAtTime(0.4, ctx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
            o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.16);
        } catch (e) { /*ignore*/ }
    }

    /*sound toggle*/
    $('#muteBtn')?.addEventListener('click', e => {
        muted = !muted;
        e.currentTarget.textContent = 'sound: ' + (muted ? 'off' : 'on');
        e.currentTarget.setAttribute('aria-pressed', muted);
    });

    /*confetti*/
    const cv = $('#confetti'), c = cv?.getContext('2d');
    const palette = ['#ec3750', '#ff8c37', '#33d6a6', '#5bc0de', '#338eda', '#a633d6'];
    let bits = [], raf;
    const fit = () => { if (cv) { cv.width = innerWidth; cv.height = innerHeight; } };
    fit();
    addEventListener('resize', fit);
    function burst() {
        if (!c) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        for (let i = 0; i < 160; i++) {
            bits.push({
                x: innerWidth / 2, y: innerHeight + 0.6,
                vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 16 - 4,
                w: 6 + Math.random() * 6, h: 3 + Math.random() * 6,
                rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
                color: palette[i % palette.length], life: 0
            });
        }
        cancelAnimationFrame(raf); tick();
    }
    function tick() {
        c.clearRect(0, 0, cv.width, cv.height);
        bits = bits.filter(b => b.y < cv.height + 20 && b.life < 260);
        for (const b of bits) {
            b.vy += 0.3; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.rot += b.vr; b.life++;
            c.save(); c.translate(b.x, b.y); c.rotate(b.rot);
            c.fillStyle = b.color; c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.restore();
        }
        if (bits.length) raf = requestAnimationFrame(tick);
    }
    $('#confettiBtn')?.addEventListener('click', burst);

    /* cool images */
    $$('[data-src]').forEach(el => {
        const im = new Image();
        im.alt = '';
        im.onload = () => { el.classList.remove('ph'); el.replaceChildren(im); };
        im.src = el.dataset.src;
    });
    const clip = $('.clip');
    clip?.addEventListener('error', () => { clip.hidden = true; });
})();