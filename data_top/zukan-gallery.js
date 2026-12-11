document.addEventListener('DOMContentLoaded', function () {
    const gallery = document.getElementById('fish-gallery-dialog');
    const info = document.getElementById('fish-info-dialog');
    if (!gallery || !info || typeof gallery.showModal !== 'function') return;

    // Use the existing guide as the source for every photo and species description.
    const photos = Array.from(document.querySelectorAll('.fish-card')).flatMap(card =>
        Array.from(card.querySelectorAll('.photo-gallery img')).map(image => ({ card, image }))
    );
    if (!photos.length) return;

    const viewport = document.getElementById('fish-gallery-viewport');
    const ring = document.getElementById('fish-gallery-ring');
    const thumbnails = document.getElementById('fish-gallery-thumbnails');
    const name = document.getElementById('selected-fish-name');
    const counter = document.getElementById('fish-photo-count');
    const infoContent = document.getElementById('fish-info-content');
    const launch = document.getElementById('open-fish-gallery');
    const detailsButton = document.getElementById('open-fish-info');
    const angle = 360 / photos.length;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let position = 0;
    let touchStart = null;
    let ignoreClickUntil = 0;
    let infoReturnTarget = null;

    function language() {
        return document.documentElement.lang === 'en' ? 'en' : 'ja';
    }

    function localize(element, attribute, japanese, english) {
        element.setAttribute(`data-${attribute}-ja`, japanese);
        element.setAttribute(`data-${attribute}-en`, english);
        if (attribute === 'text') {
            element.textContent = language() === 'en' ? english : japanese;
        } else {
            element.setAttribute(attribute, language() === 'en' ? english : japanese);
        }
    }

    function currentIndex() {
        return ((position % photos.length) + photos.length) % photos.length;
    }

    function distanceTo(index) {
        let distance = (index - currentIndex() + photos.length) % photos.length;
        if (distance > photos.length / 2) distance -= photos.length;
        return distance;
    }

    const cards = [];
    const thumbnailButtons = [];
    photos.forEach((photo, index) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'gallery-card';
        card.style.setProperty('--card-angle', `${index * angle}deg`);
        const image = photo.image.cloneNode();
        image.draggable = false;
        card.append(image);
        card.addEventListener('click', function () {
            if (Date.now() < ignoreClickUntil) return;
            if (index === currentIndex()) {
                openInfo();
            } else {
                position += distanceTo(index);
                render();
            }
        });
        ring.append(card);
        cards.push(card);

        const thumbnail = document.createElement('button');
        thumbnail.type = 'button';
        thumbnail.className = 'gallery-thumbnail';
        const smallImage = photo.image.cloneNode();
        smallImage.alt = '';
        smallImage.removeAttribute('data-alt-en');
        smallImage.removeAttribute('data-alt-ja');
        smallImage.loading = 'lazy';
        smallImage.draggable = false;
        thumbnail.append(smallImage);
        thumbnail.addEventListener('click', function () {
            position += distanceTo(index);
            render();
        });
        thumbnails.append(thumbnail);
        thumbnailButtons.push(thumbnail);
    });

    function render() {
        const selected = currentIndex();
        ring.style.setProperty('--carousel-rotation', `${-position * angle}deg`);
        photos.forEach((photo, index) => {
            const active = index === selected;
            const japaneseName = photo.card.querySelector('h3.lang-ja').textContent;
            const englishName = photo.card.querySelector('h3.lang-en').textContent;
            const distance = distanceTo(index);
            const visible = Math.abs(distance) <= 2;
            cards[index].style.setProperty('--card-scale', active ? '1' : '0.82');
            cards[index].style.setProperty('--card-tilt', `${Math.sign(distance) * 24}deg`);
            cards[index].setAttribute('aria-current', String(active));
            cards[index].setAttribute('aria-hidden', String(!visible));
            cards[index].tabIndex = active ? 0 : -1;
            if (active) {
                cards[index].setAttribute('aria-haspopup', 'dialog');
            } else {
                cards[index].removeAttribute('aria-haspopup');
            }
            localize(cards[index], 'aria-label',
                `${japaneseName}：写真${index + 1}、${active ? '詳しい情報を見る' : 'この写真を選ぶ'}`,
                `${englishName}: photo ${index + 1}, ${active ? 'view details' : 'select this photo'}`);
            thumbnailButtons[index].setAttribute('aria-current', String(active));
            localize(thumbnailButtons[index], 'aria-label',
                `${japaneseName}：写真${index + 1}を選ぶ`,
                `${englishName}: select photo ${index + 1}`);
            if (active) localize(name, 'text', japaneseName, englishName);
        });
        counter.textContent = `${selected + 1} / ${photos.length}`;
        // Scroll only the thumbnail strip; keep the page and carousel still.
        const thumbnail = thumbnailButtons[selected];
        thumbnails.scrollTo({
            left: thumbnail.offsetLeft - thumbnails.clientWidth / 2 + thumbnail.offsetWidth / 2,
            behavior: reducedMotion.matches ? 'instant' : 'smooth'
        });
    }

    function resizeCarousel() {
        const width = Math.max(120, Math.min(viewport.clientWidth * 0.64, viewport.clientHeight * 1.05, 500));
        const radius = width * 0.82 / (2 * Math.tan(Math.PI / Math.max(3, photos.length))) + 20;
        viewport.style.setProperty('--carousel-card-width', `${width}px`);
        viewport.style.setProperty('--carousel-radius', `${radius}px`);
        viewport.style.setProperty('--carousel-perspective', `${radius * 1.8 + 500}px`);
    }

    function openGallery() {
        gallery.showModal();
        document.documentElement.classList.add('fish-gallery-open');
        resizeCarousel();
        render();
        cards[currentIndex()].focus({ preventScroll: true });
    }

    function openInfo(trigger) {
        infoReturnTarget = trigger || cards[currentIndex()];
        const photo = photos[currentIndex()];
        const image = photo.image.cloneNode();
        image.className = 'fish-info-photo';
        const details = photo.card.querySelector('.fish-content').cloneNode(true);
        const warnings = Array.from(photo.card.closest('.content-section').querySelectorAll('.toxic-warning'))
            .map(warning => warning.cloneNode(true));
        infoContent.replaceChildren(image, ...warnings, details);
        info.showModal();
        info.scrollTop = 0;
    }

    document.getElementById('previous-fish-photo').addEventListener('click', function () {
        position -= 1;
        render();
    });
    document.getElementById('next-fish-photo').addEventListener('click', function () {
        position += 1;
        render();
    });
    document.getElementById('close-fish-gallery').addEventListener('click', () => gallery.close());
    document.getElementById('close-fish-info').addEventListener('click', () => info.close());
    detailsButton.addEventListener('click', () => openInfo(detailsButton));
    launch.addEventListener('click', openGallery);
    gallery.addEventListener('close', function () {
        if (info.open) info.close();
        document.documentElement.classList.remove('fish-gallery-open');
        launch.focus({ preventScroll: true });
    });
    info.addEventListener('close', function () {
        if (gallery.open) infoReturnTarget.focus({ preventScroll: true });
    });
    info.addEventListener('click', function (event) {
        if (event.target !== info) return;
        const bounds = info.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) info.close();
    });
    gallery.addEventListener('keydown', function (event) {
        if (info.open || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            position += event.key === 'ArrowLeft' ? -1 : 1;
            render();
            if (cards.includes(document.activeElement)) cards[currentIndex()].focus({ preventScroll: true });
        }
    });
    viewport.addEventListener('touchstart', function (event) {
        touchStart = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    viewport.addEventListener('touchend', function (event) {
        if (!touchStart || !event.changedTouches.length) return;
        const deltaX = event.changedTouches[0].clientX - touchStart.x;
        const deltaY = event.changedTouches[0].clientY - touchStart.y;
        touchStart = null;
        if (Math.abs(deltaX) < 40 || Math.abs(deltaX) < Math.abs(deltaY) * 1.5) return;
        event.preventDefault();
        ignoreClickUntil = Date.now() + 400;
        position += deltaX < 0 ? 1 : -1;
        render();
    }, { passive: false });
    viewport.addEventListener('touchcancel', () => { touchStart = null; });
    window.addEventListener('resize', resizeCarousel);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeCarousel).observe(viewport);

    document.getElementById('gallery-launch-area').hidden = false;
});
