/* The home page: two things a visitor can move. The seam between the two bags at the top, and the rail with every color.
   Without this file both stand still: the seam in the middle, one bag on the rail, and every strip a plain link. */
(() => {
    'use strict';
    const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

    // ---------- The seam ----------
    const pair = $('.pair'), knob = $('.knob'), slide = $('.seam input');
    if (pair && knob && slide) {
        const least = +slide.min, most = +slide.max; let at = 0;
        const move = d => { at = Math.max(least, Math.min(most, d)); pair.style.setProperty('--d', at.toFixed(1)); slide.value = at; slide.setAttribute('aria-valuetext', at > 60 ? 'more of the black bag' : at < -60 ? 'more of the tan bag' : 'half and half'); };
        let from = null;                                                       // where the finger was, where the seam was, and how many of the photograph's pixels go into one of the page's
        knob.addEventListener('mousedown', e => e.preventDefault());           // or the browser takes the photograph itself in its hand
        knob.addEventListener('pointerdown', e => { if (e.button) return; from = [e.clientX, at, 1671 / $('.sheet').getBoundingClientRect().width]; knob.setPointerCapture(e.pointerId); });
        knob.addEventListener('pointermove', e => { if (from) move(from[1] + (e.clientX - from[0]) * from[2]); });
        for (const end of ['pointerup', 'pointercancel']) knob.addEventListener(end, () => { from = null; });
        slide.addEventListener('input', () => move(+slide.value)); move(0);
    }

    // ---------- The rail ----------
    // The bags and their colors are in two files that come after this one, so it waits until the page is ready
    document.addEventListener('DOMContentLoaded', () => {
    const rail = $('.strips'), card = $('.hung');
    if (!rail || !card || !window.BAGS || !window.LOOK) return;
    const strips = $$('a', rail), bags = new Map(BAGS.map(b => [b.code, b])), touch = matchMedia('(hover: none)'), still = matchMedia('(prefers-reduced-motion: reduce)');
    const words = b => { const look = LOOK[b.code]; return { name: b.parts.map((p, i, all) => { const s = document.createElement('span'); s.className = 'whole'; s.textContent = p + (i < all.length - 1 ? '\u00a0/' : ''); return s; }).flatMap((s, i) => (i ? [' ', s] : [s])), told: b.told, how: !look ? 'No photo yet' : look.photo ? 'Photograph' : 'Drawing' }; };
    let on = strips.find(a => a.dataset.code === card.dataset.code), wanted = null;
    const place = () => { const r = rail.getBoundingClientRect(), s = on.getBoundingClientRect(); card.style.setProperty('--x', `${(s.left + s.width / 2 - r.left).toFixed(1)}px`); };
    const mark = a => { on.classList.remove('on'); on.tabIndex = -1; on = a; on.classList.add('on'); on.tabIndex = 0; };
    // A bag that has just been hung swings a little on its loop, away from where it came, and is still again in under half a second
    let sway; const swing = way => { if (still.matches) return; if (sway) sway.cancel(); sway = $('.hanger', card).animate([{ rotate: `${way * 2.2}deg` }, { rotate: `${way * -0.7}deg`, offset: 0.6 }, { rotate: '0deg' }], { duration: 420, easing: 'ease-out' }); };
    function hang(a) {
        if (a === on && card.dataset.code === a.dataset.code) return; const was = strips.indexOf(on); mark(a); const b = bags.get(a.dataset.code); if (!b) return;
        const way = Math.sign(strips.indexOf(a) - was) || 1, say = words(b), img = $('img', card), show = () => {
            if (wanted !== a) return; card.setAttribute('href', a.getAttribute('href')); card.dataset.code = b.code; const told = $('.told', card).children;
            told[0].replaceChildren(...say.name); told[1].textContent = b.code.replace('-', ' '); told[2].textContent = say.told; told[3].textContent = say.how; card.classList.toggle('bare', !LOOK[b.code]); place();
        };
        wanted = a; if (!LOOK[b.code]) { show(); return; }                      // nothing to show yet but its name
        const next = new Image(), file = `/pictures/rail/${b.code}.webp`; next.src = file; next.decode().then(() => { if (wanted === a) { img.setAttribute('src', file); show(); swing(way); } }, () => {});      // the bag and its name change together
    }
    strips.forEach(a => { a.tabIndex = -1; }); mark(on); place();
    addEventListener('resize', place, { passive: true });
    rail.addEventListener('pointerover', e => { const a = e.pointerType === 'mouse' && e.target.closest('a'); if (a) hang(a); });
    rail.addEventListener('focusin', e => { const a = e.target.closest('a'); if (a) hang(a); });
    rail.addEventListener('keydown', e => {                                    // one stop for the whole rail; the arrows run along it
        const i = strips.indexOf(on), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: strips.length - 1 }[e.key]; if (to === undefined) return;
        e.preventDefault(); const a = strips[Math.max(0, Math.min(strips.length - 1, to))]; a.focus(); a.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    // On a phone the rail slides under the thumb and whatever passes the middle is hung. A tap on a strip brings it there; the bag below is the way to its page.
    const middle = () => { const r = rail.getBoundingClientRect(), x = r.left + r.width / 2; return strips.reduce((best, a) => { const s = a.getBoundingClientRect(), far = Math.abs(s.left + s.width / 2 - x); return far < best[1] ? [a, far] : best; }, [on, Infinity])[0]; };
    const slides = () => rail.scrollWidth > rail.clientWidth + 1;
    let due = 0; rail.addEventListener('scroll', () => { if (!slides()) return; cancelAnimationFrame(due); due = requestAnimationFrame(() => hang(middle())); }, { passive: true });
    rail.addEventListener('click', e => { const a = e.target.closest('a'); if (a && touch.matches && slides()) { e.preventDefault(); a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: still.matches ? 'auto' : 'smooth' }); } });
    const start = () => { if (slides()) rail.scrollLeft = on.offsetLeft + on.offsetWidth / 2 - rail.clientWidth / 2; }; start(); addEventListener('load', start);
    });
})();
