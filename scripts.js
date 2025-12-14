
async function loadCatalogIfNeeded(){
    const el = document.getElementById('course-grid');
    if(!el) return;
    try{
        const res = await fetch(API + '/courses');
        const data = await res.json();
        el.innerHTML = data.map(cardHTML).join('');
        attachCardEvents();
    }catch(err){
        el.innerHTML = '<div>Помилка завантаження курсів. Перевірте підключення до API.</div>';
        console.error("Помилка завантаження каталогу:", err);
    }
}

/**
 * @param {object} c
 */
function cardHTML(c){
    if (!c || !c.id) return ''; 
    
    if (typeof escapeHtml !== 'function') {
        console.error('Функція escapeHtml не визначена!');
        return ''; 
    }
    
    return `
    <div class="card" data-id="${String(c.id)}">
        <div style="height:160px;background:#eee;border-radius:8px;display:flex;align-items:center;justify-content:center">${String(c.image || '📘')}</div>
        <h4>${escapeHtml(c.title || '')}</h4>
        <div class="meta">
            <div class="muted">${escapeHtml(c.instructor || '')}</div>
            <div><strong>${c.price > 0 ? String(c.price) + '₴' : 'Безкоштовно'}</strong></div>
        </div>
        <p style="margin-top:8px;color:var(--muted);font-size:14px">${escapeHtml(c.short || '')}</p>
        <div style="margin-top:auto;display:flex;gap:8px;margin-top:12px">
            <button class="btn btn-primary open-course">Деталі</button>
            <button class="btn btn-secondary enroll" data-id="${String(c.id)}">Записатися</button>
        </div>
    </div>`;
}

function attachCardEvents(){
    document.querySelectorAll('.open-course').forEach(b=>{
        b.addEventListener('click', (e)=>{
            const id = e.target.closest('.card').dataset.id;
            location.href = `course.html?id=${id}`;
        });
    });
    document.querySelectorAll('.enroll').forEach(b=>{
        b.addEventListener('click', (e)=>{
            const id = b.dataset.id;
            const priceEl = e.target.closest('.card').querySelector('strong');
            const priceText = priceEl ? priceEl.innerText : 'Незрозуміла ціна';

            window.openConfirm({
                message: `Курс ID: ${id}`,
                total: `Ціна: ${priceText}`
            }, id);
        });
    });
}
/**
 * @param {HTMLElement} m
 */
window.openModal = function(m) {
    if (m) {
        m.style.display = 'block'; 
        m.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        const backdrop = document.querySelector('.modal-backdrop');
        if (backdrop) backdrop.style.display = 'block';
    }
}

/**
 * @param {HTMLElement} m
 * @param {boolean} shouldResetForm
 */
window.closeModal = function(m, shouldResetForm = false) {
     if (m) {
        m.style.display = 'none'; 
        m.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = 'auto';
        const backdrop = document.querySelector('.modal-backdrop');
        if (backdrop) backdrop.style.display = 'none';
        if (shouldResetForm) resetForm();
    }
}

window.closeAllModals = function() {
    document.querySelectorAll('.modal').forEach(m => {
        window.closeModal(m, m.id === 'auth-modal');
    });
}

document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-modal-open]');
    if (opener) {
        e.preventDefault();
        const id = opener.getAttribute('data-modal-open');
        const modal = document.getElementById(id);
        if (modal) window.openModal(modal);
        return;
    }

    const closer = e.target.closest('[data-modal-close]');
    if (closer) {
        e.preventDefault();
        const modal = closer.closest('.modal');
        if (modal) window.closeModal(modal, modal.id === 'auth-modal');
        return;
    }

    if (e.target.classList && e.target.classList.contains('modal-backdrop')) {
        window.closeAllModals();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const root = document.querySelector('.appointment-page');
    if (!root) return;

    let selectedDoctor = null;
    let selectedPrice = 0;
    let selectedTime = null;

    const sumNameEl = document.getElementById('sum-name');
    const sumTypeEl = document.getElementById('sum-type');
    const sumPriceEl = document.getElementById('sum-price');
    const timeErrorEl = document.getElementById('time-error');
    const payBtn = document.getElementById('pay-btn');

    function parsePrice(text) {
        if (!text) return 0;
        const num = String(text).replace(/[^0-9]/g, '');
        return parseInt(num || '0', 10);
    }

    function checkForm() {
        if (!payBtn) return;
        if (selectedDoctor && selectedTime) {
            payBtn.disabled = false;
            payBtn.innerText = `Оплатити ${selectedPrice} грн`;
            if (timeErrorEl) timeErrorEl.style.display = 'none';
        } else {
            payBtn.disabled = true;
            payBtn.innerText = 'Оберіть лікаря та час';
        }
    }

    function selectDoctor(element) {
        document.querySelectorAll('.specialist-card').forEach(card => card.classList.remove('active'));
        element.classList.add('active');

        const nameEl = element.querySelector('.specialist-info h4');
        const priceEl = element.querySelector('.price');
        const typeEl = element.querySelector('.specialist-info p');

        selectedDoctor = nameEl ? nameEl.innerText.trim() : null;
        selectedPrice = priceEl ? parsePrice(priceEl.innerText) : 0;

        if (sumNameEl) { sumNameEl.innerText = selectedDoctor || '—'; sumNameEl.style.color = '#007BFF'; }
        if (sumPriceEl) sumPriceEl.innerText = selectedPrice + ' грн';
        if (sumTypeEl && typeEl) sumTypeEl.innerText = typeEl.innerText;

        checkForm();
    }

    function selectTime(element) {
        if (element.classList.contains('disabled')) return;
        document.querySelectorAll('.btn-time').forEach(b => b.classList.remove('active'));
        element.classList.add('active');
        selectedTime = element.innerText.trim();
        checkForm();
    }

    function openConfirmModal() {
        const modal = document.getElementById('confirm-modal');
        if (!modal) return;
        const finalName = modal.querySelector('#final-name');
        const finalTime = modal.querySelector('#final-time');
        const finalPrice = modal.querySelector('#final-price');
        if (finalName) finalName.innerText = selectedDoctor || '—';
        if (finalTime) finalTime.innerText = selectedTime || '—';
        if (finalPrice) finalPrice.innerText = (selectedPrice || 0) + ' грн';

        if (typeof window.openModal === 'function') {
            window.openModal(modal);
        } else {
            modal.style.display = 'block';
        }
    }

    function closeConfirmModal() {
        const modal = document.getElementById('confirm-modal');
        if (!modal) return;
        if (typeof window.closeModal === 'function') {
            window.closeModal(modal);
        } else {
            modal.style.display = 'none';
        }
        window.location.href = 'index.html';
    }

    document.querySelectorAll('.specialist-card').forEach(card => {
        card.addEventListener('click', () => selectDoctor(card));
    });
    document.querySelectorAll('.btn-time').forEach(btn => {
        btn.addEventListener('click', () => selectTime(btn));
    });
    if (payBtn) payBtn.addEventListener('click', openConfirmModal);
    const confirmCloseBtn = document.querySelector('#confirm-modal .btn-primary');
    if (confirmCloseBtn) confirmCloseBtn.addEventListener('click', closeConfirmModal);

    checkForm();
});


/**
 * @param {object} details
 * @param {string} courseId
 */
window.openConfirm = function ({ message = '', total = '' } = {}, courseId) {
    const modal = document.getElementById('confirm-modal');
    if (!modal) return;
    const details = modal.querySelector('.confirmation-details');
    if (details) details.innerHTML = `<p>${message}</p><div class="total-price">${total}</div>`;
    openModal(modal);
    
    const yes = document.getElementById('confirm-yes');
    
    if (!courseId) {
        yes.onclick = () => { alert('Помилка: Не вибрано курс.'); closeAllModals(); };
        return;
    }
    
    yes.onclick = async ()=>{
        try{
            const r = await fetch(API + '/courses/'+courseId+'/enroll', {method:'POST'});
            if(r.ok) alert('Ви записані на курс!');
            else alert('Не вдалось записатись');
        }catch(err){ alert('Помилка запису. Перевірте підключення.'); }
        closeAllModals();
    };
};

function attachFilterHandlers(){
    const apply = document.getElementById('apply-filters');
    if(!apply) return;
    apply.addEventListener('click', async ()=>{
        const cat = document.getElementById('filter-category').value;
        const level = document.getElementById('filter-level').value;
        const q = document.getElementById('filter-search').value;
        let url = API + '/courses?';
        
        if(cat) url += 'category='+encodeURIComponent(cat)+'&';
        if(level) url += 'level='+encodeURIComponent(level)+'&';
        if(q) url += 'q='+encodeURIComponent(q)+'&';

        try{
            const res = await fetch(url);
            const data = await res.json();
            const grid = document.getElementById('course-grid');
            if (grid) {
                grid.innerHTML = data.map(cardHTML).join('');
                attachCardEvents();
            }
        }catch(err){ 
            console.error("Помилка фільтрації:", err); 
            document.getElementById('course-grid').innerHTML = '<div>Помилка застосування фільтрів</div>';
        }
    });
}

async function loadCourseIfNeeded(){
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    
    if(!id) return;
    
    const courseTitleEl = document.getElementById('course-title');

    try{
        const res = await fetch(API+ '/courses/' + id);
        
        if(!res.ok) { 
            if (courseTitleEl) courseTitleEl.innerText='Курс не знайдено'; 
            return; 
        }
        
        const c = await res.json();
        
        if (courseTitleEl) courseTitleEl.innerText = c.title;
        
        const instructorEl = document.getElementById('course-instructor');
        if (instructorEl) instructorEl.innerText = 'Інструктор: ' + c.instructor;
        
        const descriptionEl = document.getElementById('course-description');
        if (descriptionEl) descriptionEl.innerText = c.full || c.short;
        
        const ml = document.getElementById('course-modules');
        if (ml) ml.innerHTML = (c.modules || []).map(m=>`<li>${escapeHtml(m)}</li>`).join('');
        
        const enroll = document.getElementById('enroll-btn');
        if (enroll) {
            enroll.onclick = ()=> window.openConfirm(
                {
                    message: `Курс: ${c.title}`, 
                    total: `Ціна: ${c.price > 0 ? c.price + '₴' : 'Безкоштовно'}`
                }, 
                c.id
            );
        }
    }catch(err){
        console.error("Помилка завантаження курсу:", err);
        if (courseTitleEl) courseTitleEl.innerText='Помилка завантаження даних курсу';
    }
}
/**
 * @param {string} s 
 */
function escapeHtml(s){ 
    if(!s) return ''; 
    return String(s).replace(/[&<>"']/g, (m)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); 
}

document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('auth-modal');
    const openBtns = document.querySelectorAll('[data-modal-open="auth-modal"]'); 
    const closeBtn = document.querySelector('#auth-modal .modal-close-btn');
    
    const toggleBtn = document.getElementById('toggle-btn');
    const toggleLabel = document.getElementById('toggle-label');
    const modalTitle = document.getElementById('modal-title');
    const submitBtn = document.getElementById('submit-btn');
    const nameField = document.getElementById('name-field');
    const authForm = document.getElementById('auth-form');

    if (!modal) {
        console.warn("Модальне вікно 'auth-modal' не знайдено. Логіка авторизації буде вимкнена.");
    }

    let isLoginMode = true;
    function resetForm() {
        if (authForm) authForm.reset();
        isLoginMode = true;
        if (modalTitle) modalTitle.innerText = "Вхід у CONSULT PRO";
        if (submitBtn) submitBtn.innerText = "Увійти";
        if (toggleLabel) toggleLabel.innerText = "Немає облікового запису?";
        if (toggleBtn) toggleBtn.innerText = "Зареєструватися";
        if (nameField) nameField.style.display = "none";
    }
    openBtns.forEach(btn => {
        btn.addEventListener('click', (e) => { 
            e.preventDefault();
            window.openModal(modal); 
        });
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', () => window.closeModal(modal, true));
    }
    
    window.addEventListener('click', (e) => { 
        if (e.target === modal) window.closeModal(modal, true);
    });

    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            isLoginMode = !isLoginMode;
            if (isLoginMode) {
                modalTitle.innerText = "Вхід у CONSULT PRO";
                submitBtn.innerText = "Увійти";
                toggleLabel.innerText = "Немає облікового запису?";
                toggleBtn.innerText = "Зареєструватися";
                if (nameField) nameField.style.display = "none";
            } else {
                modalTitle.innerText = "Реєстрація нового користувача";
                submitBtn.innerText = "Реєструватися";
                toggleLabel.innerText = "Вже є акаунт?";
                toggleBtn.innerText = "Увійти";
                if (nameField) nameField.style.display = "block";
            }
        });
    }
    if (authForm) {
        authForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const action = isLoginMode ? "Ви успішно увійшли!" : "Акаунт створено!";
            alert(action);
            window.closeModal(modal, true);
        });
    }
    loadCatalogIfNeeded();
    attachFilterHandlers();
    loadCourseIfNeeded();
});

document.addEventListener('DOMContentLoaded', () => {
    const wizardForm = document.getElementById('appointment-wizard');
    if (!wizardForm) return;

    let currentStep = 1;
    const totalSteps = 4;
    const appointmentData = {
        service: 'psychology',
        specialist: 'Олена Коваль',
        date: '2025-12-15',
        time: '11:30'
    };

    function capitalize(s) {
        if (!s) return '';
        const map = {
            'psychology': 'Психологія',
            'law': 'Юридична консультація',
            'finance': 'Фінансовий консалтинг'
        };
        return map[s] || (s.charAt(0).toUpperCase() + s.slice(1));
    }

    function updateUI() {
        document.querySelectorAll('.wizard-step').forEach(stepEl => {
            const stepNum = parseInt(stepEl.getAttribute('data-step'));
            stepEl.classList.toggle('active', stepNum === currentStep);
        });

        document.querySelectorAll('.step-content').forEach(contentEl => {
            const stepNum = parseInt(contentEl.getAttribute('data-step'));
            contentEl.classList.toggle('active', stepNum === currentStep);
        });

        if (currentStep >= 2) {
            const el = document.getElementById('selected-service-name');
            if (el) el.textContent = capitalize(appointmentData.service);
        }
        if (currentStep >= 3) {
            const el = document.getElementById('selected-specialist-name');
            if (el) el.textContent = appointmentData.specialist;
        }
        if (currentStep === 4) {
            const s1 = document.getElementById('summary-service');
            const s2 = document.getElementById('summary-specialist');
            const s3 = document.getElementById('summary-date');
            const s4 = document.getElementById('summary-time');
            if (s1) s1.textContent = capitalize(appointmentData.service);
            if (s2) s2.textContent = appointmentData.specialist;
            if (s3) s3.textContent = new Date(appointmentData.date).toLocaleDateString('uk-UA');
            if (s4) s4.textContent = appointmentData.time;
        }

        document.title = `Онлайн Запис на Консультацію | Крок ${currentStep}`;
    }

    function nextStep() {
        if (currentStep === 1 && !appointmentData.service) { alert('Будь ласка, виберіть послугу!'); return; }
        if (currentStep === 2 && !appointmentData.specialist) { alert('Будь ласка, виберіть спеціаліста!'); return; }
        if (currentStep === 3 && !appointmentData.time) { alert('Будь ласка, виберіть час!'); return; }

        if (currentStep < totalSteps) {
            currentStep++;
            updateUI();
        }
    }

    function prevStep() {
        if (currentStep > 1) {
            currentStep--;
            updateUI();
        }
    }

    window.nextStep = nextStep;
    window.prevStep = prevStep;
    window.capitalize = capitalize;
    updateUI();
    document.querySelectorAll('.service-option').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.service-option').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            appointmentData.service = card.getAttribute('data-service');
        });
    });
    document.querySelectorAll('.specialist-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.specialist-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            appointmentData.specialist = card.getAttribute('data-name');
        });
    });

    document.querySelectorAll('.time-slot').forEach(slot => {
        slot.addEventListener('click', () => {
            document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
            slot.classList.add('selected');
            appointmentData.time = slot.getAttribute('data-time');
        });
    });

    const dateInput = document.getElementById('date-select');
    if (dateInput) {
        dateInput.addEventListener('change', (e) => { appointmentData.date = e.target.value; });
    }
    wizardForm.addEventListener('submit', (e) => {
        e.preventDefault();
        alert(`Запис підтверджено!\nПослуга: ${capitalize(appointmentData.service)}\nСпеціаліст: ${appointmentData.specialist}\nДата та час: ${new Date(appointmentData.date).toLocaleDateString('uk-UA')} о ${appointmentData.time}`);
    });
});
let isLoginMode = true;

function resetForm() {
    const authForm = document.getElementById('auth-form');
    const modalTitle = document.getElementById('modal-title');
    const submitBtn = document.getElementById('submit-btn');
    const toggleLabel = document.getElementById('toggle-label');
    const toggleBtn = document.getElementById('toggle-btn');
    const nameField = document.getElementById('name-field');
    
    if (authForm) authForm.reset();
    isLoginMode = true;
    if (modalTitle) modalTitle.innerText = "Вхід у CONSULT PRO";
    if (submitBtn) submitBtn.innerText = "Увійти";
    if (toggleLabel) toggleLabel.innerText = "Немає облікового запису?";
    if (toggleBtn) toggleBtn.innerText = "Зареєструватися";
    if (nameField) nameField.style.display = "none";
}

document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('auth-modal');
    const modalOpenSelectors = '#open-login-modal, [data-modal-open="auth-modal"]';
    const openBtns = document.querySelectorAll(modalOpenSelectors); 
    
    const closeBtn = document.querySelector('#auth-modal .modal-close-btn');
    
    const toggleBtn = document.getElementById('toggle-btn');
    const toggleLabel = document.getElementById('toggle-label');
    const modalTitle = document.getElementById('modal-title');
    const submitBtn = document.getElementById('submit-btn');
    const nameField = document.getElementById('name-field');
    const authForm = document.getElementById('auth-form');
    if (!modal) {
        console.warn("Модальне вікно 'auth-modal' не знайдено.");
    }
    
    openBtns.forEach(btn => {
        btn.addEventListener('click', (e) => { 
            e.preventDefault();
            window.openModal(modal); 
        });
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', () => window.closeModal(modal, true));
    }
    window.addEventListener('click', (e) => { 
        if (e.target === modal) window.closeModal(modal, true);
    });

    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            isLoginMode = !isLoginMode;
            if (isLoginMode) {
                modalTitle.innerText = "Вхід у CONSULT PRO";
                submitBtn.innerText = "Увійти";
                toggleLabel.innerText = "Немає облікового запису?";
                toggleBtn.innerText = "Зареєструватися";
                if (nameField) nameField.style.display = "none";
            } else {
                modalTitle.innerText = "Реєстрація нового користувача";
                submitBtn.innerText = "Реєструватися";
                toggleLabel.innerText = "Вже є акаунт?";
                toggleBtn.innerText = "Увійти";
                if (nameField) nameField.style.display = "block";
            }
        });
    }

    if (authForm) {
        authForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const action = isLoginMode ? "Ви успішно увійшли!" : "Акаунт створено!";
            alert(action);
            window.closeModal(modal, true);
        });
    }

    loadCatalogIfNeeded();
    attachFilterHandlers();
    loadCourseIfNeeded();
});