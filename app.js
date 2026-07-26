/* ==========================================================================
   AURA COFFEE — APP.JS
   Hero = scroll-driven image sequence from "coffee zip" folder.
   Everything else = counters, lightbox, slider, tabs, form.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initHero();
    initNavbarScroll();
    initAnimatedCounters();
    initGalleryLightbox();
    initTestimonialSlider();
    initMenuTabs();
    initContactForm();
});

/* ==========================================================================
   HERO — ULTRA-SMOOTH 60FPS SCROLL-DRIVEN VIDEO ENGINE (LERP + RAF)
   
   How it works:
   - Scroll listener updates `targetProgress` smoothly.
   - A continuous 60FPS requestAnimationFrame loop smoothly lerps `currentProgress`
     towards `targetProgress` (ease factor 0.12).
   - `video.currentTime` is updated smoothly in the RAF loop, eliminating decoding jitter.
   ========================================================================== */
function initHero() {
    const video = document.getElementById('hero-video');
    const heroSection = document.getElementById('hero');
    const preloader = document.getElementById('frame-preloader');
    const progressBar = document.getElementById('preloader-progress');
    const statusText = document.getElementById('preloader-status');
    const heroContent = document.getElementById('hero-content');
    const initialTitle = document.getElementById('hero-initial-title');

    if (!video || !heroSection) return;

    let targetProgress = 0;
    let currentProgress = 0;
    let isVideoReady = false;

    // --- Video preload progress ---
    function updateVideoProgress() {
        if (video.buffered.length > 0 && video.duration) {
            const pct = Math.round((video.buffered.end(0) / video.duration) * 100);
            if (progressBar) progressBar.style.width = pct + '%';
            if (statusText) statusText.textContent = pct + '%';
        }
    }

    video.addEventListener('progress', updateVideoProgress);

    function onVideoReady() {
        if (isVideoReady) return;
        isVideoReady = true;
        if (progressBar) progressBar.style.width = '100%';
        if (statusText) statusText.textContent = '100%';
        setTimeout(() => {
            if (preloader) preloader.classList.add('hidden');
        }, 200);
    }

    video.addEventListener('loadeddata', onVideoReady);
    video.addEventListener('canplaythrough', onVideoReady);

    // Fallback preloader hide
    setTimeout(() => {
        if (preloader && !preloader.classList.contains('hidden')) {
            preloader.classList.add('hidden');
        }
    }, 1500);

    // --- Scroll listener (calculates targetProgress) ---
    function onScroll() {
        const rect = heroSection.getBoundingClientRect();
        const scrollable = heroSection.scrollHeight - window.innerHeight;
        const scrolled = -rect.top;
        targetProgress = Math.max(0, Math.min(1, scrolled / scrollable));
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // --- 60FPS Butter-Smooth Render Loop (Lerp Interpolation) ---
    function renderLoop() {
        // Smooth lerp equation: current += (target - current) * ease
        const ease = 0.12;
        const diff = targetProgress - currentProgress;
        
        if (Math.abs(diff) > 0.0001) {
            currentProgress += diff * ease;
        } else {
            currentProgress = targetProgress;
        }

        // Apply smooth video currentTime
        if (video.duration && !isNaN(video.duration)) {
            const targetTime = currentProgress * video.duration;
            // Only seek if difference is noticeable to save CPU
            if (Math.abs(video.currentTime - targetTime) > 0.01) {
                video.currentTime = targetTime;
            }
        }

        // Fade out "AURA COFFEE" title during first 25% of scroll (reaches 0 opacity at 25%)
        if (initialTitle) {
            const fadeProgress = Math.min(1, currentProgress / 0.25);
            const opacity = Math.max(0, 1 - fadeProgress);
            initialTitle.style.opacity = opacity.toFixed(3);
            initialTitle.style.transform = `translate(-50%, calc(-50% - ${fadeProgress * 50}px))`;
            initialTitle.style.visibility = opacity <= 0.001 ? 'hidden' : 'visible';
        }

        // Reveal end overlay content near 80%
        if (heroContent) {
            if (currentProgress > 0.8) {
                heroContent.classList.add('visible');
            } else {
                heroContent.classList.remove('visible');
            }
        }

        requestAnimationFrame(renderLoop);
    }

    requestAnimationFrame(renderLoop);
}

/* ==========================================================================
   NAVBAR
   ========================================================================== */
function initNavbarScroll() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 50);
    });
}

/* ==========================================================================
   ANIMATED COUNTERS
   ========================================================================== */
function initAnimatedCounters() {
    const container = document.getElementById('counters-container');
    if (!container) return;

    let done = false;
    const observer = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && !done) {
            done = true;
            container.querySelectorAll('.counter-num').forEach(el => {
                const target = parseFloat(el.dataset.target);
                const suffix = el.dataset.suffix || '';
                const decimals = parseInt(el.dataset.decimals || '0');
                const start = performance.now();
                const duration = 2000;

                (function tick(now) {
                    const t = Math.min(1, (now - start) / duration);
                    const ease = 1 - Math.pow(1 - t, 3);
                    const val = target * ease;
                    el.textContent = (decimals ? val.toFixed(decimals) : Math.floor(val).toLocaleString()) + suffix;
                    if (t < 1) requestAnimationFrame(tick);
                    else el.textContent = (decimals ? target.toFixed(decimals) : target.toLocaleString()) + suffix;
                })(start);
            });
        }
    }, { threshold: 0.3 });
    observer.observe(container);
}

/* ==========================================================================
   GALLERY LIGHTBOX
   ========================================================================== */
function initGalleryLightbox() {
    const items = document.querySelectorAll('.masonry-item');
    const lightbox = document.getElementById('lightbox');
    if (!lightbox) return;

    const img = document.getElementById('lightbox-img');
    const caption = document.getElementById('lightbox-caption');
    let idx = 0;

    const data = Array.from(items).map(el => ({
        src: el.dataset.full,
        cap: el.dataset.caption
    }));

    function show(i) {
        idx = (i + data.length) % data.length;
        img.src = data[idx].src;
        caption.textContent = data[idx].cap;
        lightbox.classList.add('active');
    }

    items.forEach((el, i) => el.addEventListener('click', () => show(i)));
    document.getElementById('lightbox-close').addEventListener('click', () => lightbox.classList.remove('active'));
    document.getElementById('lightbox-prev').addEventListener('click', () => show(idx - 1));
    document.getElementById('lightbox-next').addEventListener('click', () => show(idx + 1));

    window.addEventListener('keydown', e => {
        if (!lightbox.classList.contains('active')) return;
        if (e.key === 'Escape') lightbox.classList.remove('active');
        if (e.key === 'ArrowLeft') show(idx - 1);
        if (e.key === 'ArrowRight') show(idx + 1);
    });
}

/* ==========================================================================
   TESTIMONIAL SLIDER
   ========================================================================== */
function initTestimonialSlider() {
    const slides = document.querySelectorAll('.testimonial-slide');
    const dots = document.querySelectorAll('.dot');
    if (!slides.length) return;

    let cur = 0, timer;

    function go(i) {
        cur = (i + slides.length) % slides.length;
        slides.forEach(s => s.classList.remove('active'));
        dots.forEach(d => d.classList.remove('active'));
        slides[cur].classList.add('active');
        dots[cur] && dots[cur].classList.add('active');
    }

    function auto() { clearInterval(timer); timer = setInterval(() => go(cur + 1), 5000); }

    document.getElementById('slider-prev')?.addEventListener('click', () => { go(cur - 1); auto(); });
    document.getElementById('slider-next')?.addEventListener('click', () => { go(cur + 1); auto(); });
    dots.forEach((d, i) => d.addEventListener('click', () => { go(i); auto(); }));

    go(0);
    auto();
}

/* ==========================================================================
   MENU TABS
   ========================================================================== */
function initMenuTabs() {
    const btns = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.tab-panel');

    btns.forEach(btn => btn.addEventListener('click', () => {
        btns.forEach(b => b.classList.remove('active'));
        panels.forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab)?.classList.add('active');
    }));
}

/* ==========================================================================
   CONTACT FORM
   ========================================================================== */
function initContactForm() {
    const form = document.getElementById('contact-form');
    const success = document.getElementById('contact-success');
    if (!form) return;

    form.addEventListener('submit', e => {
        e.preventDefault();
        form.style.display = 'none';
        success?.classList.add('active');
    });
}
