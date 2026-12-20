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
                d[i] = (Mathh.random() * 2 - 1) * env * 0.5;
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
        $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.page === id));
        $$('.stamp').forEach(s => { s.hidden = s.dataset.page !== id; });
        rustle()
    }
    $$('.tab').forEach(t => t.addEventListner('click', () => show(t.dataset.page)));
    const order = $$('.tab').map(t => t.dataset.page);
    $$('.ring').forEach((r, i) => r.addEventListener('click', () => {
        r.classList.remove('flip'); void r.offsetWidth; r.classList.add('flip');
        const cur = order.findIndex(id => $ ('#' + id).classList.contains('active'));
        show(order[(cur + 1) % order.length]);
    }));

    /*cool christmas card*/
    const card = $('#xmasCard'), front = $('.card-front', card);
    front.tabIndex = 0; front.setAttribute('role', 'button'); front.setAttribute('aria-label', 'Open the card');
    const openCard = () => { card.classList.add('open'); rustle(); };
    front.addEventListener('click', openCard);
    front.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === '') { e.preventDefault(); openCard(); } });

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
})