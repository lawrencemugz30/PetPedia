// UI Sounds (Base64 Data URIs as requested)
const hoverSoundURI = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'; // Short micro-tick
const clickSoundURI = 'data:audio/wav;base64,UklGRn4AAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAAABkYXRhXgAAAP//AQD//wEA//8BAP//AQD//wEA//8BAP//AQD//wEA//8BAP//AQD//wEA//8BAP//AQD//wEA//8BAP//AQD//wEA//8BAP//AQD//wEA//8BAP//AQD//wEA//8BAP//AQD//wEA//8BAP//AQA='; // Short pop

// Audio elements setup
const hoverAudio = new Audio(hoverSoundURI);
const clickAudio = new Audio(clickSoundURI);
hoverAudio.volume = 0.2;
clickAudio.volume = 0.4;

let isSoundEnabled = true;

function playSound(type) {
    if (!isSoundEnabled) return;
    try {
        if (type === 'hover') {
            hoverAudio.currentTime = 0;
            hoverAudio.play().catch(e => { }); // Catch autoplay restrictions
        } else {
            clickAudio.currentTime = 0;
            clickAudio.play().catch(e => { });
        }
    } catch (e) { }
}

const animalDatabase = translations.animals;

// App State
let currentCategory = null;
let currentLang = 'en';
let currentAnimalId = null;
let selectedCommonAnimalId = null;

// DOM Elements
const landingView = document.getElementById('landing-view');
const listView = document.getElementById('list-view');
const detailView = document.getElementById('detail-view');
const landingPreviewImg = document.getElementById('landing-preview-img');
const listTitle = document.getElementById('list-title');
const animalGrid = document.getElementById('animal-grid');
const searchInput = document.getElementById('search-input');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupInteractions();
    setupThemeAndAudio();
    updateLanguage('en');
    initAuth();
    initVisualEnhancements();
});

function initVisualEnhancements() {
    // Scroll animations setup
    document.querySelectorAll('.category-card, .common-animal-card, .detail-section').forEach(el => {
        el.classList.add('scroll-fade-up');
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.scroll-fade-up').forEach(el => observer.observe(el));

    // Tilt setup
    initTilt();
}

function initTilt() {
    if (typeof VanillaTilt !== 'undefined' && window.matchMedia("(pointer: fine)").matches) {
        // Cards with backgrounds get glare
        VanillaTilt.init(document.querySelectorAll('.category-card, .animal-item-card'), {
            max: 10,
            speed: 400,
            glare: true,
            "max-glare": 0.15
        });
        
        // Transparent common animal cards get NO glare (prevents rectangular box artifact)
        VanillaTilt.init(document.querySelectorAll('.common-animal-card'), {
            max: 15,
            speed: 400,
            glare: false
        });
    }
}

function updateLanguage(lang) {
    currentLang = lang;

    // Update static elements
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations.ui[key] && translations.ui[key][lang]) {
            el.innerHTML = translations.ui[key][lang];
        }
    });

    // Update common animal card names
    document.querySelectorAll('[data-animal-name-id]').forEach(el => {
        const id = el.getAttribute('data-animal-name-id');
        const animal = animalDatabase.find(a => a.id === id);
        if (animal) {
            el.textContent = animal.name[lang];
        }
    });

    // Update placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (translations.ui[key] && translations.ui[key][lang]) {
            el.placeholder = translations.ui[key][lang];
        }
    });

    // Re-render context specific texts
    if (currentCategory) {
        if (currentCategory === 'general') {
            listTitle.textContent = translations.ui.generalTitle[lang];
        } else if (currentCategory === 'aklan') {
            listTitle.textContent = translations.ui.aklanTitle[lang];
        } else if (currentCategory === 'favorites') {
            listTitle.textContent = translations.ui.favTitle[lang];
        }

        renderGrid(currentCategory, searchInput.value);
    }

    // Ensure "About" modal contents update if language changed while open
    if (!document.getElementById('about-modal').classList.contains('hidden')) {
        // This is handled by the overall [data-i18n] query selector above,
        // but explicit re-check for dynamic elements can go here if needed.
    }

    if (detailView.classList.contains('active-view') && currentAnimalId) {

        const animal = animalDatabase.find(a => a.id === currentAnimalId);
        if (animal) {
            document.getElementById('detail-title').textContent = animal.name[lang];
            
            const detailStatusContainer = document.getElementById('detail-status-container');
            if (animal.status && detailStatusContainer) {
                const sClass = `status-badge ${animal.status.toLowerCase()}`;
                const sText = translations.ui[`status${animal.status}`][lang];
                detailStatusContainer.innerHTML = `<div class="${sClass}" style="font-size: 0.9rem; padding: 0.3rem 0.8rem; margin-bottom: 1.5rem;">${sText}</div>`;
            }

            document.getElementById('detail-desc').textContent = animal.desc[lang];
            document.getElementById('detail-history').textContent = animal.history[lang];
            document.getElementById('detail-diet').textContent = animal.diet[lang];

            const factsList = document.getElementById('detail-facts');
            factsList.innerHTML = '';
            animal.facts[lang].forEach(fact => {
                const li = document.createElement('li');
                li.textContent = fact;
                factsList.appendChild(li);
            });
        }
    }

    // Sync Custom Dropdown Label
    const langLabel = document.getElementById('currentLangLabel');
    if (langLabel) langLabel.textContent = lang.toUpperCase();

    // Reset dropdown items active state
    document.querySelectorAll('.dropdown-item').forEach(item => {
        item.classList.toggle('active', item.dataset.value === lang);
    });

    document.body.classList.remove('no-scroll');
}

function setupThemeAndAudio() {
    const themeBtn = document.getElementById('themeToggle');
    const audioBtn = document.getElementById('audioToggle');

    themeBtn.addEventListener('click', () => {
        playSound('click');
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        themeBtn.classList.toggle('active', isDark);
        themeBtn.innerHTML = isDark ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
    });

    audioBtn.addEventListener('click', () => {
        isSoundEnabled = !isSoundEnabled;
        audioBtn.classList.toggle('active', !isSoundEnabled);

        const detailVideo = document.getElementById('detail-video');
        if (detailVideo) detailVideo.muted = !isSoundEnabled;

        if (isSoundEnabled) {
            audioBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
            playSound('click');
        } else {
            audioBtn.innerHTML = '<i class="fa-solid fa-volume-xmark"></i>';
        }
    });

    // Landing view hover interactions
    const categoryCards = document.querySelectorAll('.category-card');
    categoryCards.forEach(card => {
        card.addEventListener('mouseenter', (e) => {
            playSound('hover');
        });

        card.addEventListener('click', () => {
            playSound('click');
            const cat = card.dataset.category;
            openListView(cat);
        });
    });
}

function setupInteractions() {
    const langTrigger = document.getElementById('langTrigger');
    const langMenu = document.getElementById('langMenu');
    const dropdownItems = document.querySelectorAll('.dropdown-item');

    if (langTrigger) {
        langTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            const isHidden = langMenu.classList.contains('hidden');
            langMenu.classList.toggle('hidden');
            
            // Add scroll lock for mobile view menu
            if (window.innerWidth <= 768) {
                document.body.classList.toggle('no-scroll', isHidden);
            }
            
            if (isSoundEnabled) playSound('click');
        });
    }

    dropdownItems.forEach(item => {
        item.addEventListener('click', () => {
            const val = item.dataset.value;
            updateLanguage(val);
            langMenu.classList.add('hidden');
            document.body.classList.remove('no-scroll');
            if (isSoundEnabled) playSound('click');
            
            // Update active state in menu
            dropdownItems.forEach(di => di.classList.toggle('active', di.dataset.value === val));
        });
    });

    document.addEventListener('click', (e) => {
        if (langMenu && !langMenu.classList.contains('hidden') && !e.target.closest('#customLangDropdown')) {
            langMenu.classList.add('hidden');
            document.body.classList.remove('no-scroll');
        }
    });

    document.getElementById('list-back-btn').addEventListener('click', () => {
        playSound('click');
        showView(landingView);
    });

    document.getElementById('detail-back-btn').addEventListener('click', () => {
        playSound('click');
        if (currentCategory) {
            showView(listView);
        } else {
            showView(landingView);
        }
    });

    document.getElementById('header-logo').addEventListener('click', () => {
        playSound('click');
        showView(landingView);
        updateActiveNav('homeNavBtn');
    });

    document.getElementById('homeNavBtn').addEventListener('click', () => {
        playSound('click');
        showView(landingView);
        updateActiveNav('homeNavBtn');
    });

    document.getElementById('animalsNavBtn').addEventListener('click', () => {
        playSound('click');
        showView(landingView);
        updateActiveNav('animalsNavBtn');
        setTimeout(() => {
            const anchor = document.getElementById('common-animals-section-anchor');
            if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    });

    document.getElementById('aboutNavBtn').addEventListener('click', () => {
        playSound('click');
        toggleAboutModal(true);
    });



    document.getElementById('quizNavBtn').addEventListener('click', () => {
        playSound('click');
        openQuizView();
        updateActiveNav('quizNavBtn');
    });

    searchInput.addEventListener('input', (e) => {
        renderGrid(currentCategory, e.target.value);
    });
}

function updateActiveNav(btnId) {
    document.querySelectorAll('.app-nav .nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.id === btnId);
    });
}

function showView(viewToShow) {
    const detailVideo = document.getElementById('detail-video');
    if (detailVideo && viewToShow !== detailView) {
        detailVideo.pause();
    }

    [landingView, listView, detailView, quizView].forEach(view => {
        view.classList.remove('active-view');
        view.classList.add('hidden');
    });

    viewToShow.classList.remove('hidden');
    viewToShow.classList.add('active-view');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Update active nav based on view
    if (viewToShow === landingView) {
        updateActiveNav('homeNavBtn');
    } else {
        // Clear active states if not on landing (unless we specifically set it via click)
    }
}

function openListView(category) {
    currentCategory = category;
    listTitle.textContent = category === 'general' ? translations.ui.generalTitle[currentLang] : translations.ui.aklanTitle[currentLang];
    searchInput.value = '';

    renderGrid(category, '');
    showView(listView);
}

function renderGrid(category, searchTerm) {
    animalGrid.innerHTML = '';

    const filteredAnimals = animalDatabase.filter(animal => {
        let matchesCategory = false;
        if (category === 'favorites') {
            const session = JSON.parse(localStorage.getItem('pp_session') || '{}');
            const favs = JSON.parse(localStorage.getItem('pp_favs_' + session.username) || '[]');
            matchesCategory = favs.includes(animal.id);
        } else {
            matchesCategory = animal.category === category;
        }

        const matchesSearch = animal.name[currentLang].toLowerCase().includes(searchTerm.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    filteredAnimals.forEach(animal => {
        const card = document.createElement('div');
        card.className = 'animal-item-card';
        card.onmouseenter = () => playSound('hover');

        const statusClass = animal.status ? `status-badge ${animal.status.toLowerCase()}` : '';
        const statusText = animal.status ? translations.ui[`status${animal.status}`][currentLang] : '';
        const badgeHTML = animal.status ? `<div class="${statusClass}">${statusText}</div>` : '';

        card.innerHTML = `
            <div class="animal-item-info" onclick="openDetailView('${animal.id}')" style="cursor: pointer;">
                ${badgeHTML}
                <h3>${animal.name[currentLang]}</h3>
                <p>${animal.desc[currentLang]}</p>
            </div>
            <div class="animal-item-img">
                <img src="${animal.image}" alt="${animal.name[currentLang]}" id="grid-img-${animal.id}">
            </div>
        `;
        animalGrid.appendChild(card);
        handleImageLoad(document.getElementById(`grid-img-${animal.id}`));
    });

    initTilt();

    if (filteredAnimals.length === 0) {
        animalGrid.innerHTML = '<p style="color: var(--text-secondary); width: 100%; grid-column: 1/-1;">' + translations.ui.noResults[currentLang] + '</p>';
    }
}

/**
 * Display the animal's fallback image when no video is configured or video loading fails.
 */
function showDetailImage(detailImg, detailVideo, imageSrc) {
    detailVideo.onerror = null;
    detailVideo.pause();
    detailVideo.style.display = 'none';
    detailVideo.removeAttribute('src');
    detailVideo.load();
    detailImg.style.display = 'block';
    detailImg.src = imageSrc;
    handleImageLoad(detailImg);
}

function openDetailView(id) {
    playSound('click');
    currentAnimalId = id;
    const animal = animalDatabase.find(a => a.id === id);
    if (!animal) return;

    document.getElementById('detail-title').textContent = animal.name[currentLang];

    const detailFavBtn = document.getElementById('detail-fav-btn');
    const session = JSON.parse(localStorage.getItem('pp_session') || 'null');
    if (session && session.username && session.username !== 'Guest') {
        detailFavBtn.style.display = 'inline-flex';
        let favs = JSON.parse(localStorage.getItem('pp_favs_' + session.username) || '[]');
        const isFav = favs.includes(animal.id);
        detailFavBtn.innerHTML = isFav ? '<i class="fa-solid fa-heart" style="color: var(--primary-color);"></i>' : '<i class="fa-regular fa-heart"></i>';
        
        detailFavBtn.onclick = () => {
            playSound('click');
            favs = JSON.parse(localStorage.getItem('pp_favs_' + session.username) || '[]');
            if (favs.includes(animal.id)) {
                favs = favs.filter(id => id !== animal.id);
                detailFavBtn.innerHTML = '<i class="fa-regular fa-heart"></i>';
            } else {
                favs.push(animal.id);
                detailFavBtn.innerHTML = '<i class="fa-solid fa-heart" style="color: var(--primary-color);"></i>';
            }
            localStorage.setItem('pp_favs_' + session.username, JSON.stringify(favs));
        };
    } else {
        detailFavBtn.style.display = 'none';
        detailFavBtn.onclick = null;
    }

    
    const detailStatusContainer = document.getElementById('detail-status-container');
    if (animal.status && detailStatusContainer) {
        const sClass = `status-badge ${animal.status.toLowerCase()}`;
        const sText = translations.ui[`status${animal.status}`][currentLang];
        detailStatusContainer.innerHTML = `<div class="${sClass}" style="font-size: 0.9rem; padding: 0.3rem 0.8rem; margin-bottom: 1.5rem;">${sText}</div>`;
    } else if (detailStatusContainer) {
        detailStatusContainer.innerHTML = '';
    }

    document.getElementById('detail-desc').textContent = animal.desc[currentLang];
    document.getElementById('detail-history').textContent = animal.history[currentLang];
    document.getElementById('detail-diet').textContent = animal.diet[currentLang];

    const detailImg = document.getElementById('detail-img');
    const detailVideo = document.getElementById('detail-video');

    detailImg.style.opacity = '0';
    detailVideo.style.opacity = '0';

    setTimeout(() => {
        if (animal.video) {
            detailImg.style.display = 'none';
            detailVideo.style.display = 'block';
            detailVideo.onerror = () => showDetailImage(detailImg, detailVideo, animal.image);
            detailVideo.poster = animal.image;
            detailVideo.src = animal.video;
            detailVideo.muted = !isSoundEnabled;
            detailVideo.style.opacity = '1';
            detailVideo.play().catch(() => {
                detailVideo.muted = true;
                detailVideo.play().catch(() => {});
            });
        } else {
            showDetailImage(detailImg, detailVideo, animal.image);
        }
    }, 150);

    const factsList = document.getElementById('detail-facts');
    factsList.innerHTML = '';
    animal.facts[currentLang].forEach(fact => {
        const li = document.createElement('li');
        li.textContent = fact;
        factsList.appendChild(li);
    });

    showView(detailView);
}

// ===== AUTH SYSTEM (localStorage-based) =====

function initAuth() {
    const session = JSON.parse(localStorage.getItem('pp_session') || 'null');
    if (session && session.username) {
        showUserBadge(session.username);
        document.getElementById('login-modal').classList.add('hidden');
        if (session.username !== 'Guest') {
            const favCard = document.getElementById('favorites-card');
            if (favCard) favCard.style.display = 'block';
        }
    }
    setupPasswordValidation();
}

function setupPasswordValidation() {
    const regPassword = document.getElementById('reg-password');
    const regConfirm = document.getElementById('reg-confirm');
    const strengthEl = document.getElementById('pw-strength');
    const matchEl = document.getElementById('pw-match');

    if (regPassword) {
        regPassword.addEventListener('input', () => {
            const password = regPassword.value;
            const strength = getPasswordStrength(password);
            
            strengthEl.className = 'pw-feedback ' + strength.class;
            strengthEl.textContent = password.length > 0 ? strength.text : '';
        });
    }

    if (regConfirm && regPassword) {
        regConfirm.addEventListener('input', () => {
            if (regConfirm.value === '') {
                matchEl.textContent = '';
                return;
            }
            if (regConfirm.value === regPassword.value) {
                matchEl.className = 'pw-feedback match-success';
                matchEl.textContent = 'Passwords match ✓';
            } else {
                matchEl.className = 'pw-feedback match-error';
                matchEl.textContent = 'Passwords do not match ✗';
            }
        });
    }
}

function getPasswordStrength(pw) {
    if (pw.length === 0) return { text: '', class: '' };
    if (pw.length < 6) return { text: 'Weak (min. 6 chars)', class: 'strength-weak' };

    // Simple strength logic
    let score = 0;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[@$!%*?&]/.test(pw)) score++;

    if (score >= 2) return { text: 'Strong Password', class: 'strength-strong' };
    if (score === 1) return { text: 'Fair Password', class: 'strength-fair' };
    return { text: 'Weak Password', class: 'strength-weak' };
}

function showUserBadge(username) {
    const badge = document.getElementById('user-badge');
    const badgeName = document.getElementById('user-badge-name');
    badgeName.textContent = username;
    badge.classList.remove('hidden');
}

function hideUserBadge() {
    document.getElementById('user-badge').classList.add('hidden');
}

function switchTab(tab) {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');

    if (tab === 'login') {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
        tabLogin.classList.add('active');
        tabRegister.classList.remove('active');
        document.getElementById('login-error').textContent = '';
    } else {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
        tabLogin.classList.remove('active');
        tabRegister.classList.add('active');
        document.getElementById('register-error').textContent = '';
    }
}

function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    const users = JSON.parse(localStorage.getItem('pp_users') || '{}');

    if (!users[username]) {
        errorEl.textContent = 'Account not found. Please register first.';
        return;
    }
    if (users[username] !== password) {
        errorEl.textContent = 'Incorrect password. Please try again.';
        return;
    }

    // Success
    localStorage.setItem('pp_session', JSON.stringify({ username }));
    document.getElementById('login-modal').classList.add('hidden');
    showUserBadge(username);
    playSound('click');
    const favCard = document.getElementById('favorites-card');
    if (favCard) favCard.style.display = 'block';
}

function handleRegister(event) {
    event.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;
    const errorEl = document.getElementById('register-error');

    if (password !== confirm) {
        errorEl.textContent = 'Passwords do not match.';
        return;
    }
    if (password.length < 6) {
        errorEl.textContent = 'Password must be at least 6 characters.';
        return;
    }

    const users = JSON.parse(localStorage.getItem('pp_users') || '{}');
    if (users[username]) {
        errorEl.textContent = 'Username already taken. Please choose another.';
        return;
    }

    users[username] = password;
    localStorage.setItem('pp_users', JSON.stringify(users));
    localStorage.setItem('pp_session', JSON.stringify({ username }));

    // Show success feedback
    showToast('Registration successful! Welcome, ' + username);

    document.getElementById('login-modal').classList.add('hidden');
    showUserBadge(username);
    playSound('click');
    const favCard = document.getElementById('favorites-card');
    if (favCard) favCard.style.display = 'block';
}

function handleGuestLogin() {
    const guestName = 'Guest';
    localStorage.setItem('pp_session', JSON.stringify({ username: guestName }));
    document.getElementById('login-modal').classList.add('hidden');
    showUserBadge(guestName);
    playSound('click');
}

function handleLogout() {
    localStorage.removeItem('pp_session');
    hideUserBadge();
    const favCard = document.getElementById('favorites-card');
    if (favCard) favCard.style.display = 'none';
    // Clear form fields and show login modal again
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    document.getElementById('login-error').textContent = '';
    switchTab('login');
    document.getElementById('login-modal').classList.remove('hidden');
    playSound('click');
}

// ===== ABOUT MODAL =====

function openAboutModal() {
    toggleAboutModal(true);
}

function closeAboutModal() {
    toggleAboutModal(false);
}

// ===== FEEDBACK MODAL =====

function openFeedbackModal() {
    const session = JSON.parse(localStorage.getItem('pp_session') || 'null');
    if (session && session.username && session.username !== 'Guest') {
        document.getElementById('feedback-name').value = session.username;
    }
    document.getElementById('feedback-modal').classList.remove('hidden');
    playSound('click');
}

function closeFeedbackModal() {
    document.getElementById('feedback-modal').classList.add('hidden');
}

async function handleFeedback(event) {
    event.preventDefault();
    if (isSoundEnabled) playSound('click');

    const submitBtn = document.getElementById('feedback-submit-btn');
    const name = document.getElementById('feedback-name').value.trim();
    const subject = document.getElementById('feedback-subject').value;
    const message = document.getElementById('feedback-message').value.trim();

    // Original button content to restore later
    const originalBtnHTML = submitBtn.innerHTML;

    try {
        // Show loading state
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Sending...';

        const response = await fetch('https://formsubmit.co/ajax/mariconsoriano30@gmail.com', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                name: name,
                subject: '[PetPedia Feedback] ' + subject,
                message: message,
                _subject: '[PetPedia Feedback] ' + subject + ' \u2014 from ' + name
            })
        });

        const data = await response.json();

        if (data.success === 'true' || response.ok) {
            showToast('Feedback sent successfully! Thank you, ' + name + '.');
            closeFeedbackModal();
            document.getElementById('feedback-form').reset();
        } else {
            throw new Error('Form submission failed');
        }
    } catch (error) {
        console.error('Feedback Error:', error);
        showToast('Failed to send feedback. Please try again later or use the contact number.');
    } finally {
        // Restore button state
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHTML;
    }
}

// ===== BACK TO TOP =====

const backToTopBtn = document.getElementById('back-to-top');

window.addEventListener('scroll', () => {
    const header = document.querySelector('.app-header');
    const footer = document.querySelector('.app-footer');

    // Back to top logic
    if (window.scrollY > 400) {
        backToTopBtn.classList.add('visible');
    } else {
        backToTopBtn.classList.remove('visible');
    }

    // Header hide logic (when reaching footer)
    if (footer) {
        const footerRect = footer.getBoundingClientRect();
        if (footerRect.top < window.innerHeight - 50) {
            header.classList.add('header-hidden');
        } else {
            header.classList.remove('header-hidden');
        }

        // --- Desktop-only: hide sticky media panel before it hits the footer ---
        const isDesktop = window.innerWidth > 900;
        const detailRight = document.querySelector('.detail-right');
        if (detailRight) {
            if (isDesktop) {
                const detailRect = detailRight.getBoundingClientRect();
                // Fade out when the bottom of the media panel
                // is within 80px of the footer's top edge
                if (detailRect.bottom >= footerRect.top - 80) {
                    detailRight.classList.add('media-hidden');
                } else {
                    detailRight.classList.remove('media-hidden');
                }
            } else {
                // Always remove on mobile
                detailRight.classList.remove('media-hidden');
            }
        }
    }
}, { passive: true });


backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    playSound('click');
});

// ===== FOOTER QUICK LINKS =====

document.addEventListener('DOMContentLoaded', () => {
    // Home link
    const footerHomeLink = document.getElementById('footer-home-link');
    if (footerHomeLink) {
        footerHomeLink.addEventListener('click', (e) => {
            e.preventDefault();
            playSound('click');
            showView(landingView);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
    // About link
    const footerAboutLink = document.getElementById('footer-about-link');
    if (footerAboutLink) {
        footerAboutLink.addEventListener('click', (e) => {
            e.preventDefault();
            openAboutModal();
        });
    }

    // General Animals link
    const footerGeneralLink = document.getElementById('footer-general-link');
    if (footerGeneralLink) {
        footerGeneralLink.addEventListener('click', (e) => {
            e.preventDefault();
            playSound('click');
            openListView('general');
        });
    }

    // Aklan Animals link
    const footerAklanLink = document.getElementById('footer-aklan-link');
    if (footerAklanLink) {
        footerAklanLink.addEventListener('click', (e) => {
            e.preventDefault();
            playSound('click');
            openListView('aklan');
        });
    }

    // Privacy Policy
    const privacyLink = document.getElementById('footer-privacy-link');
    if (privacyLink) {
        privacyLink.addEventListener('click', (e) => {
            e.preventDefault();
            showToast('Privacy Policy: We do not collect or share any personal data. All user data is stored locally in your browser only.');
        });
    }

    // Terms of Service
    const termsLink = document.getElementById('footer-terms-link');
    if (termsLink) {
        termsLink.addEventListener('click', (e) => {
            e.preventDefault();
            showToast('Terms of Service: PetPedia is for educational purposes only. All content is provided as-is. \u00A9 2026 Lawrence Magharing.');
        });
    }

    // Quiz link in footer
    const footerQuizLink = document.getElementById('footer-quiz-link');
    if (footerQuizLink) {
        footerQuizLink.addEventListener('click', (e) => {
            e.preventDefault();
            playSound('click');
            openQuizView();
            updateActiveNav('quizNavBtn');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
});

// ===== TOAST NOTIFICATION =====

function showToast(message) {
    const existing = document.getElementById('app-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'app-toast';
    toast.className = 'app-toast';
    toast.innerHTML = '<i class="fa-solid fa-circle-info"></i> ' + message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('toast-visible'));

    setTimeout(() => {
        toast.classList.remove('toast-visible');
        setTimeout(() => toast.remove(), 400);
    }, 5000);
}

// Utility to handle image loading fades
function handleImageLoad(imgElement) {
    const wrapper = imgElement.parentElement;
    if (wrapper) wrapper.classList.add('skeleton');

    imgElement.classList.add('img-fade-in');
    imgElement.onload = () => {
        imgElement.classList.add('img-loaded');
        if (wrapper) wrapper.classList.remove('skeleton');
    };
    // If cached
    if (imgElement.complete) {
        imgElement.classList.add('img-loaded');
        if (wrapper) wrapper.classList.remove('skeleton');
    }
}

// ===== COMMON ANIMALS SECTION LOGIC =====

function selectCommonAnimal(id) {
    if (isSoundEnabled) playSound('click');
    selectedCommonAnimalId = id;
    
    // Update UI selection state
    document.querySelectorAll('.common-animal-card').forEach(card => {
        card.classList.toggle('selected', card.dataset.animalId === id);
    });

    // Show Next button container if hidden
    const nextContainer = document.getElementById('common-next-container');
    if (nextContainer.style.display === 'none') {
        nextContainer.style.display = 'flex';
        // Added slight delay to ensure the display change takes effect before scrolling
        setTimeout(() => {
            nextContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
    }
}

function goToCommonDetail() {
    if (selectedCommonAnimalId) {
        if (isSoundEnabled) playSound('click');
        currentCategory = null; // Important: Clear category context since we're coming from Home
        openDetailView(selectedCommonAnimalId);
    }
}

// ===== ABOUT MODAL LOGIC =====

function toggleAboutModal(show) {
    const modal = document.getElementById('about-modal');
    if (!modal) return;
    
    if (show) {
        modal.classList.remove('hidden');
        document.body.classList.add('no-scroll');
        if (isSoundEnabled) playSound('click');
    } else {
        modal.classList.add('hidden');
        document.body.classList.remove('no-scroll');
    }
}

// ===== QUIZ ENGINE =====

const quizView = document.getElementById('quiz-view');

let quizState = {
    questions: [],
    currentIndex: 0,
    score: 0,
    totalQuestions: 10,
    answered: false
};

function openQuizView() {
    showView(quizView);
    showQuizStartScreen();
}

function showQuizStartScreen() {
    document.getElementById('quiz-start-screen').style.display = 'flex';
    document.getElementById('quiz-active-area').style.display = 'none';
    document.getElementById('quiz-results-screen').style.display = 'none';

    // Show best score if exists
    const session = JSON.parse(localStorage.getItem('pp_session') || 'null');
    const key = session && session.username ? 'pp_quiz_best_' + session.username : 'pp_quiz_best_guest';
    const best = localStorage.getItem(key);
    const bestEl = document.getElementById('quiz-best-score');
    if (best) {
        bestEl.style.display = 'flex';
        document.getElementById('quiz-best-val').textContent = best;
    } else {
        bestEl.style.display = 'none';
    }
}

// Difficulty buttons
document.querySelectorAll('.quiz-diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        playSound('click');
        document.querySelectorAll('.quiz-diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    });
});

// Start button
document.getElementById('quiz-start-btn').addEventListener('click', () => {
    playSound('click');
    const activeBtn = document.querySelector('.quiz-diff-btn.active');
    quizState.totalQuestions = parseInt(activeBtn.dataset.difficulty);
    startQuiz();
});

// Back button
document.getElementById('quiz-back-btn').addEventListener('click', () => {
    playSound('click');
    showView(landingView);
    updateActiveNav('homeNavBtn');
});

// Next question button
document.getElementById('quiz-next-btn').addEventListener('click', () => {
    playSound('click');
    quizState.currentIndex++;
    if (quizState.currentIndex >= quizState.questions.length) {
        showQuizResults();
    } else {
        renderQuizQuestion();
    }
});

// Retry & Home
document.getElementById('quiz-retry-btn').addEventListener('click', () => {
    playSound('click');
    showQuizStartScreen();
});

document.getElementById('quiz-home-btn').addEventListener('click', () => {
    playSound('click');
    showView(landingView);
    updateActiveNav('homeNavBtn');
});

function startQuiz() {
    quizState.questions = generateQuizQuestions(quizState.totalQuestions);
    quizState.currentIndex = 0;
    quizState.score = 0;

    document.getElementById('quiz-start-screen').style.display = 'none';
    document.getElementById('quiz-active-area').style.display = 'block';
    document.getElementById('quiz-results-screen').style.display = 'none';

    // Scroll to top of quiz view for first question
    const quizHeader = document.querySelector('.quiz-view-header');
    if (quizHeader) {
        setTimeout(() => quizHeader.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }

    renderQuizQuestion();
}

function generateQuizQuestions(count) {
    const allAnimals = shuffleArray([...animalDatabase]);
    const questions = [];
    const types = ['identify', 'diet', 'origin', 'trivia'];

    // For each animal, pick a random type so every playthrough is different
    for (let i = 0; i < Math.min(count * 2, allAnimals.length * types.length); i++) {
        const animal = allAnimals[i % allAnimals.length];
        const shuffledTypes = shuffleArray([...types]);
        const type = shuffledTypes[i % shuffledTypes.length];
        const q = createQuestion(animal, type, allAnimals);
        if (q) questions.push(q);
    }

    // Final shuffle for fully random order
    return shuffleArray(questions).slice(0, count);
}

function createQuestion(animal, type, allAnimals) {
    const lang = currentLang;
    const animalName = animal.name[lang];

    switch (type) {
        case 'identify': {
            const wrongOptions = allAnimals
                .filter(a => a.id !== animal.id)
                .sort(() => Math.random() - 0.5)
                .slice(0, 3)
                .map(a => a.name[lang]);

            const options = shuffleArray([animalName, ...wrongOptions]);
            return {
                type: 'identify',
                image: animal.image,
                question: translations.ui.quizIdentify[lang],
                options,
                answer: animalName,
                detail: animal.desc[lang],
                icon: 'fa-image',
                badge: 'Identify'
            };
        }
        case 'diet': {
            const correctDiet = animal.diet[lang];
            // Create short diet labels
            const dietShort = extractDietType(correctDiet);
            const allDiets = allAnimals
                .filter(a => a.id !== animal.id)
                .map(a => extractDietType(a.diet[lang]))
                .filter((v, i, s) => s.indexOf(v) === i && v !== dietShort);

            if (allDiets.length < 3) return createQuestion(animal, 'trivia', allAnimals);

            const wrongDiets = shuffleArray(allDiets).slice(0, 3);
            const options = shuffleArray([dietShort, ...wrongDiets]);

            return {
                type: 'diet',
                image: null,
                question: translations.ui.quizDiet[lang].replace('{animal}', animalName),
                options,
                answer: dietShort,
                detail: correctDiet,
                icon: 'fa-leaf',
                badge: 'Diet'
            };
        }
        case 'origin': {
            const historyText = animal.history[lang];
            const correctOrigin = extractOriginHint(historyText, animal, lang);
            const allOrigins = allAnimals
                .filter(a => a.id !== animal.id)
                .map(a => extractOriginHint(a.history[lang], a, lang))
                .filter((v, i, s) => s.indexOf(v) === i && v !== correctOrigin);

            if (allOrigins.length < 3) return createQuestion(animal, 'identify', allAnimals);

            const wrongOrigins = shuffleArray(allOrigins).slice(0, 3);
            const options = shuffleArray([correctOrigin, ...wrongOrigins]);

            return {
                type: 'origin',
                image: null,
                question: translations.ui.quizOrigin[lang].replace('{animal}', animalName),
                options,
                answer: correctOrigin,
                detail: historyText,
                icon: 'fa-earth-asia',
                badge: 'Origin'
            };
        }
        case 'trivia': {
            const facts = animal.facts[lang];
            if (!facts || facts.length === 0) return createQuestion(animal, 'identify', allAnimals);

            const correctFact = facts[Math.floor(Math.random() * facts.length)];
            const otherFacts = allAnimals
                .filter(a => a.id !== animal.id)
                .flatMap(a => a.facts[lang])
                .sort(() => Math.random() - 0.5)
                .slice(0, 3);

            if (otherFacts.length < 3) return createQuestion(animal, 'identify', allAnimals);

            const options = shuffleArray([correctFact, ...otherFacts]);
            return {
                type: 'trivia',
                image: null,
                question: translations.ui.quizTrivia[lang].replace('{animal}', animalName),
                options,
                answer: correctFact,
                detail: correctFact,
                icon: 'fa-lightbulb',
                badge: 'Trivia'
            };
        }
    }
    return null;
}

function extractDietType(dietText) {
    // Get diet type from the description (the first part before semicolon)
    const parts = dietText.split(';');
    return parts[0].trim();
}

function extractOriginHint(historyText, animal, lang) {
    // Use category-based origin hints
    if (animal.category === 'aklan') {
        const locations = {
            'ak-1': { en: 'Panay & Negros (Visayas)', ph: 'Panay at Negros (Visayas)', zh: '班乃岛和内格罗斯岛（米沙鄢）' },
            'ak-2': { en: 'Western Visayas (Panay)', ph: 'Kanlurang Visayas (Panay)', zh: '西米沙鄢（班乃岛）' },
            'ak-3': { en: 'Aklan Forests (Panay)', ph: 'Kagubatan ng Aklan (Panay)', zh: '阿克兰森林（班乃岛）' },
            'ak-4': { en: 'Aklan Wetlands', ph: 'Latian ng Aklan', zh: '阿克兰湿地' },
            'ak-5': { en: 'Coastal Panay', ph: 'Baybayin ng Panay', zh: '班乃岛沿海' },
            'ak-6': { en: 'Northwest Panay Peninsula', ph: 'Hilagang-Kanluran ng Panay', zh: '西北班乃半岛' },
            'ak-7': { en: 'Aklan Rice Paddies', ph: 'Palayan ng Aklan', zh: '阿克兰稻田' },
            'ak-8': { en: 'Aklan Mangroves (Panay)', ph: 'Mangrove ng Aklan (Panay)', zh: '阿克兰红树林（班乃岛）' }
        };
        return locations[animal.id] ? locations[animal.id][lang] : (lang === 'en' ? 'Aklan, Philippines' : lang === 'ph' ? 'Aklan, Pilipinas' : '阿克兰，菲律宾');
    } else {
        const locations = {
            'gen-1': { en: 'Philippine Archipelago', ph: 'Kapuluan ng Pilipinas', zh: '菲律宾群岛' },
            'gen-2': { en: 'Philippine Forests (Mindanao)', ph: 'Kagubatan ng Pilipinas (Mindanao)', zh: '菲律宾森林（棉兰老岛）' },
            'gen-3': { en: 'Mindoro Island', ph: 'Isla ng Mindoro', zh: '民都洛岛' },
            'gen-5': { en: 'Mindanao & Northern Luzon', ph: 'Mindanao at Hilagang Luzon', zh: '棉兰老岛和北吕宋' },
            'gen-6': { en: 'Across Philippines (Jungles)', ph: 'Buong Pilipinas (Kagubatan)', zh: '全菲律宾（丛林）' },
            'gen-7': { en: 'Mindanao Faunal Region', ph: 'Rehiyong Hayupan ng Mindanao', zh: '棉兰老岛动物区' },
            'gen-8': { en: 'Palawan Forests', ph: 'Kagubatan ng Palawan', zh: '巴拉望森林' },
            'gen-9': { en: 'Across the Philippines', ph: 'Buong Pilipinas', zh: '全菲律宾' },
            'gen-10': { en: 'Bohol, Samar & Leyte', ph: 'Bohol, Samar at Leyte', zh: '薄荷岛、萨马岛和莱特岛' },
            'gen-11': { en: 'Philippine Seas (Donsol & Oslob)', ph: 'Karagatan ng Pilipinas (Donsol at Oslob)', zh: '菲律宾海域（董索和奥斯洛布）' }
        };
        return locations[animal.id] ? locations[animal.id][lang] : (lang === 'en' ? 'Philippines' : lang === 'ph' ? 'Pilipinas' : '菲律宾');
    }
}

function renderQuizQuestion() {
    const q = quizState.questions[quizState.currentIndex];
    quizState.answered = false;

    // Update progress
    const progress = ((quizState.currentIndex) / quizState.questions.length) * 100;
    document.getElementById('quiz-progress-bar').style.width = progress + '%';
    document.getElementById('quiz-counter').textContent = `Question ${quizState.currentIndex + 1} / ${quizState.questions.length}`;
    document.getElementById('quiz-score-live').innerHTML = `<i class="fa-solid fa-star"></i> ${quizState.score}`;

    // Update badge
    const badge = document.getElementById('quiz-type-badge');
    badge.innerHTML = `<i class="fa-solid ${q.icon}"></i> ${q.badge}`;

    // Media
    const mediaEl = document.getElementById('quiz-question-media');
    if (q.image) {
        mediaEl.innerHTML = `<img src="${q.image}" alt="Quiz question">`;
        mediaEl.classList.add('has-media');
    } else {
        mediaEl.innerHTML = '';
        mediaEl.classList.remove('has-media');
    }

    // Question text
    document.getElementById('quiz-question-text').textContent = q.question;

    // Options
    const optionsEl = document.getElementById('quiz-options');
    const letters = ['A', 'B', 'C', 'D'];
    optionsEl.innerHTML = q.options.map((opt, i) => {
        // Truncate long trivia options
        const displayText = opt.length > 90 ? opt.substring(0, 87) + '...' : opt;
        return `<button class="quiz-option-btn" data-answer="${encodeURIComponent(opt)}" onclick="handleQuizAnswer(this)">
            <span class="option-letter">${letters[i]}</span>
            <span class="option-text">${displayText}</span>
        </button>`;
    }).join('');

    // Hide feedback
    document.getElementById('quiz-feedback').style.display = 'none';

    // Update next btn text for last question
    const nextBtnSpan = document.getElementById('quiz-next-btn').querySelector('span');
    if (quizState.currentIndex === quizState.questions.length - 1) {
        nextBtnSpan.textContent = translations.ui.quizFinishBtn[currentLang];
    } else {
        nextBtnSpan.textContent = translations.ui.quizNextBtn[currentLang];
    }

    // Re-animate card
    const card = document.getElementById('quiz-question-card');
    card.style.animation = 'none';
    card.offsetHeight; // Trigger reflow
    card.style.animation = '';

    // Smooth scroll to top of quiz area
    const quizHeader = document.querySelector('.quiz-view-header');
    if (quizHeader) {
        setTimeout(() => quizHeader.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }
}

function handleQuizAnswer(btnEl) {
    if (quizState.answered) return;
    quizState.answered = true;
    playSound('click');

    const q = quizState.questions[quizState.currentIndex];
    const selected = decodeURIComponent(btnEl.dataset.answer);
    const isCorrect = selected === q.answer;

    // Disable all buttons
    document.querySelectorAll('.quiz-option-btn').forEach(btn => {
        btn.classList.add('disabled');
        const ans = decodeURIComponent(btn.dataset.answer);
        if (ans === q.answer) {
            btn.classList.add('correct');
        }
    });

    if (isCorrect) {
        quizState.score++;
        btnEl.classList.add('correct');
    } else {
        btnEl.classList.add('wrong');
    }

    // Update live score
    document.getElementById('quiz-score-live').innerHTML = `<i class="fa-solid fa-star"></i> ${quizState.score}`;

    // Show feedback
    const feedbackEl = document.getElementById('quiz-feedback');
    const feedbackIcon = document.getElementById('quiz-feedback-icon');
    const feedbackText = document.getElementById('quiz-feedback-text');
    const feedbackDetail = document.getElementById('quiz-feedback-detail');

    feedbackEl.style.display = 'block';

    if (isCorrect) {
        feedbackIcon.textContent = '🎉';
        feedbackText.textContent = translations.ui.quizCorrect[currentLang];
        feedbackText.className = 'quiz-feedback-text correct-text';
        feedbackDetail.textContent = q.detail;
    } else {
        feedbackIcon.textContent = '😔';
        feedbackText.textContent = translations.ui.quizWrong[currentLang];
        feedbackText.className = 'quiz-feedback-text wrong-text';
        feedbackDetail.textContent = translations.ui.quizTheAnswer[currentLang] + q.answer;
    }

    // Smooth scroll to feedback
    setTimeout(() => {
        feedbackEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 200);
}

function showQuizResults() {
    document.getElementById('quiz-active-area').style.display = 'none';
    document.getElementById('quiz-results-screen').style.display = 'flex';

    // Scroll to top for results
    const quizHeader = document.querySelector('.quiz-view-header');
    if (quizHeader) {
        setTimeout(() => quizHeader.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }

    const total = quizState.questions.length;
    const correct = quizState.score;
    const wrong = total - correct;
    const pct = Math.round((correct / total) * 100);

    // Results title & emoji
    let titleKey, emoji;
    if (pct === 100) { titleKey = 'quizResultPerfect'; emoji = '🏆'; }
    else if (pct >= 80) { titleKey = 'quizResultGreat'; emoji = '🌟'; }
    else if (pct >= 60) { titleKey = 'quizResultGood'; emoji = '👏'; }
    else if (pct >= 40) { titleKey = 'quizResultOk'; emoji = '📚'; }
    else { titleKey = 'quizResultLow'; emoji = '💪'; }

    document.getElementById('quiz-results-emoji').textContent = emoji;
    document.getElementById('quiz-results-title').textContent = translations.ui[titleKey][currentLang];

    // Score ring
    document.getElementById('quiz-ring-score').textContent = correct;
    document.getElementById('quiz-ring-total').textContent = '/ ' + total;

    const circumference = 326.73;
    const offset = circumference - (correct / total) * circumference;
    const ringFill = document.getElementById('quiz-ring-fill');
    ringFill.style.strokeDashoffset = circumference; // Reset
    setTimeout(() => {
        ringFill.style.strokeDashoffset = offset;
    }, 100);

    // Ring color based on score
    if (pct >= 80) ringFill.style.stroke = '#22c55e';
    else if (pct >= 60) ringFill.style.stroke = 'var(--primary-color)';
    else if (pct >= 40) ringFill.style.stroke = '#f59e0b';
    else ringFill.style.stroke = '#ef4444';

    // Subtitle
    const subtitles = {
        en: [`You got ${correct} out of ${total} correct!`, `${pct}% accuracy — `, pct >= 60 ? 'impressive!' : 'keep learning!'],
        ph: [`Nakuha mo ang ${correct} sa ${total}!`, `${pct}% accuracy — `, pct >= 60 ? 'kahanga-hanga!' : 'patuloy na mag-aral!'],
        zh: [`你答对了${total}题中的${correct}题！`, `${pct}%准确率——`, pct >= 60 ? '令人印象深刻！' : '继续学习！']
    };
    document.getElementById('quiz-results-subtitle').textContent = subtitles[currentLang].join('');

    // Stats
    document.getElementById('quiz-stat-correct').textContent = correct;
    document.getElementById('quiz-stat-wrong').textContent = wrong;
    document.getElementById('quiz-stat-pct').textContent = pct + '%';

    // Save best score
    const session = JSON.parse(localStorage.getItem('pp_session') || 'null');
    const key = session && session.username ? 'pp_quiz_best_' + session.username : 'pp_quiz_best_guest';
    const prevBest = parseInt(localStorage.getItem(key) || '0');
    const scoreStr = `${correct}/${total}`;
    if (correct > prevBest) {
        localStorage.setItem(key, correct);
    }

    // Update progress bar to 100%
    document.getElementById('quiz-progress-bar').style.width = '100%';

    // Trigger confetti for perfect score
    if (pct === 100 && typeof confetti !== 'undefined') {
        setTimeout(() => {
            confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#2e5c3e', '#8c6a46', '#c99f74', '#ffffff']
            });
        }, 300);
    }
}

function shuffleArray(arr) {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}