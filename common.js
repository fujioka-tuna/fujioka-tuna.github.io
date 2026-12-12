document.addEventListener('DOMContentLoaded', function () {

    const languageStorageKey = 'miho-language';
    let currentLang = 'ja';

    window.setLanguage = function (language) {
        currentLang = language === 'en' ? 'en' : 'ja';
        try {
            window.localStorage.setItem(languageStorageKey, currentLang);
        } catch (error) {}
        updateLanguageDisplay();
    };

    restoreLanguage();
    window.addEventListener('pageshow', restoreLanguage);

    fetch('/header.html?v=248304680a73', { cache: 'no-store' })
        .then(response => response.ok ? response.text() : Promise.reject('File not found'))
        .then(data => {
            document.getElementById('header-placeholder').innerHTML = data;
            initializeHeaderScripts(); 
        })
        .catch(error => console.error('Error loading header:', error));

    fetch('/footer.html?v=e9330e6441ce', { cache: 'no-store' })
        .then(response => response.ok ? response.text() : Promise.reject('File not found'))
        .then(data => {
            document.getElementById('footer-placeholder').innerHTML = data;
            updateLanguageDisplay();
        })
        .catch(error => console.error('Error loading footer:', error));

    function initializeHeaderScripts() {
        const hamburgerBtn = document.getElementById('hamburger-btn');
        const mainNav = document.getElementById('main-nav');
        const dropdowns = document.querySelectorAll('.navbar .dropdown'); 
        const langToggleBtn = document.getElementById('lang-toggle');
        const header = document.getElementById('header');

        if (hamburgerBtn && mainNav) {
            hamburgerBtn.addEventListener('click', function() {
                mainNav.classList.toggle('open');
            });
        }

        dropdowns.forEach(function (dropdown) {
            const submenu = dropdown.querySelector('ul');
            const triggerLinks = dropdown.querySelectorAll(':scope > a');

            triggerLinks.forEach(function(link) {
                link.addEventListener('click', function (event) {
                    if (this.getAttribute('href') === '#') {
                        event.preventDefault();
                        event.stopPropagation();
                        const isCurrentlyOpen = submenu.classList.contains('show');
                        closeOtherDropdowns(null);
                        if (!isCurrentlyOpen) {
                            submenu.classList.add('show');
                            triggerLinks.forEach(a => a.classList.add('submenu-open'));
                        }
                    }
                });
            });
            
            dropdown.addEventListener('mouseenter', function() {
                if (window.getComputedStyle(hamburgerBtn).display === 'none') {
                    const submenu = this.querySelector('ul');
                    if (submenu) {
                        closeOtherDropdowns(submenu);
                        submenu.classList.add('show');
                        this.querySelectorAll(':scope > a').forEach(a => a.classList.add('submenu-open'));
                    }
                }
            });

            dropdown.addEventListener('mouseleave', function() {
                if (window.getComputedStyle(hamburgerBtn).display === 'none') {
                    const submenu = this.querySelector('ul');
                    if (submenu) {
                        submenu.classList.remove('show');
                        this.querySelectorAll(':scope > a').forEach(a => a.classList.remove('submenu-open'));
                    }
                }
            });
        });

        if (langToggleBtn) {
            langToggleBtn.addEventListener('click', function () {
                window.setLanguage(currentLang === 'ja' ? 'en' : 'ja');
                updateLanguageUrl();
                closeOtherDropdowns(null); 
            });
        }

        let lastScrollTop = 0;
        if (header) {
            window.addEventListener('scroll', function() {
                let scrollTop = window.pageYOffset || document.documentElement.scrollTop;
                if (scrollTop > lastScrollTop && scrollTop > header.offsetHeight){
                    header.classList.add('header-hidden');
                } else {
                    header.classList.remove('header-hidden');
                }
                lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
            }, false);
        }

        document.addEventListener('click', function (event) {
            if (mainNav && mainNav.classList.contains('open') && !mainNav.contains(event.target) && hamburgerBtn && !hamburgerBtn.contains(event.target)) {
                mainNav.classList.remove('open');
            }
            if (!event.target.closest('.navbar')) {
                closeOtherDropdowns(null);
            }
        });
        updateLanguageDisplay();
    }
    
    // --- 3. 共通のヘルパー関数 ---
    function closeOtherDropdowns(exceptThis) {
        document.querySelectorAll('.navbar .dropdown > ul').forEach(function (submenu) {
            if (submenu !== exceptThis) {
                submenu.classList.remove('show');
                if (submenu.parentElement) {
                    submenu.parentElement.querySelectorAll(':scope > a').forEach(a => a.classList.remove('submenu-open'));
                }
            }
        });
    }

    function restoreLanguage(event) {
        const requestedLanguage = new URL(window.location.href).searchParams.get('lang');
        let savedLanguage = null;
        try {
            savedLanguage = window.localStorage.getItem(languageStorageKey);
        } catch (error) {}
        const isValidLanguage = language => language === 'ja' || language === 'en';
        let language = currentLang;
        if (event && event.persisted && isValidLanguage(savedLanguage)) {
            language = savedLanguage;
        } else if (isValidLanguage(requestedLanguage)) {
            language = requestedLanguage;
        } else if (isValidLanguage(savedLanguage)) {
            language = savedLanguage;
        }
        window.setLanguage(language);
    }

    function updateLanguageDisplay() {
        document.documentElement.lang = currentLang;
        window.currentLang = currentLang;
        const langToggleBtn = document.getElementById('lang-toggle');
        if (langToggleBtn) {
            langToggleBtn.textContent = currentLang === 'ja' ? 'English' : '日本語';
        }
        document.querySelectorAll('.lang-ja').forEach(el => {
            el.style.display = currentLang === 'ja' ? '' : 'none';
        });
        document.querySelectorAll('.lang-en').forEach(el => {
            el.style.display = currentLang === 'en' ? '' : 'none';
        });
        ['text', 'alt', 'title', 'aria-label'].forEach(attribute => {
            document.querySelectorAll(`[data-${attribute}-en]`).forEach(el => {
                const japaneseKey = `data-${attribute}-ja`;
                if (!el.hasAttribute(japaneseKey)) {
                    el.setAttribute(japaneseKey, attribute === 'text' ? el.textContent : el.getAttribute(attribute));
                }
                const value = el.getAttribute(`data-${attribute}-${currentLang}`);
                if (attribute === 'text') {
                    el.textContent = value;
                } else {
                    el.setAttribute(attribute, value);
                }
            });
        });
        updateLanguageLinks();
    }

    // Change the current URL only after the visitor selects a language.
    function updateLanguageUrl() {
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.set('lang', currentLang);
        if (currentUrl.href !== window.location.href) {
            try {
                window.history.replaceState(window.history.state, '', currentUrl.pathname + currentUrl.search + currentUrl.hash);
            } catch (error) {}
        }
    }

    function updateLanguageLinks() {
        document.querySelectorAll('a[href]').forEach(link => {
            const href = link.getAttribute('href');
            if (!href || href.startsWith('#') || link.hasAttribute('download')) {
                return;
            }
            let targetUrl;
            try {
                targetUrl = new URL(href, window.location.href);
            } catch (error) {
                return;
            }
            if (targetUrl.origin !== window.location.origin || !['http:', 'https:'].includes(targetUrl.protocol)) {
                return;
            }
            if (!/\.html?$/i.test(targetUrl.pathname) && !targetUrl.pathname.endsWith('/')) {
                return;
            }
            targetUrl.searchParams.set('lang', currentLang);
            link.setAttribute('href', targetUrl.pathname + targetUrl.search + targetUrl.hash);
        });
    }
});
