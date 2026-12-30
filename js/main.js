// 1. 페이지에서 쓸 요소와 실습 기준값
const GITHUB_USER = 'jeongbeet';
const NAV_CHANGE_POINT = 60;
const SCROLL_TOP_POINT = 300;
const REVEAL_RATIO = 0.2;

const root = document.documentElement;
const header = document.querySelector('.header');
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
const scrollTopBtn = document.querySelector('.scroll-top');
const themeToggle = document.querySelector('.theme-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// 2. 메뉴에 active를 붙이면 CSS에서 숨겨 둔 목록이 펼쳐집니다.
const setMenu = (open) => {
    navMenu.classList.toggle('active', open);
    header.classList.toggle('menu-open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
};

// HTML에 onclick을 쓰면 태그에 클릭 처리 코드가 들어갑니다.
// addEventListener로 이벤트 연결을 JS로 분리하면 같은 클릭에 여러 함수를 독립적으로 등록할 수 있습니다.
// 버튼은 setMenu로 열고 닫으며, 바깥 클릭과 Esc 키도 setMenu(false)를 재사용합니다.
hamburger.addEventListener('click', (event) => {
    const open = !navMenu.classList.contains('active');
    setMenu(open);
    if (open && event.detail === 0) navMenu.querySelector('a').focus();
});

// 링크의 href와 CSS scroll-behavior를 이용하면 주소와 뒤로 가기도 유지됩니다.
document.addEventListener('click', (event) => {
    if (navMenu.classList.contains('active') && !event.target.closest('.hamburger')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navMenu.classList.contains('active')) {
        setMenu(false);
        hamburger.focus();
    }
});
header.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
window.matchMedia('(min-width: 768px)').addEventListener('change', () => setMenu(false));

// 3. 현재 스크롤 위치에 따라 헤더와 맨 위로 버튼을 갱신합니다.
const updateScroll = () => {
    header.classList.toggle('scrolled', window.scrollY >= NAV_CHANGE_POINT);
    scrollTopBtn.classList.toggle('show', window.scrollY >= SCROLL_TOP_POINT);
};
window.addEventListener('scroll', updateScroll, { passive: true });
window.addEventListener('pageshow', updateScroll);
updateScroll();

scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    document.querySelector('.logo').focus({ preventScroll: true });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
});

// 4. 이벤트 → 테마 변경 → CSS 변수와 버튼 아이콘 변경
let theme = 'light';
try {
    if (localStorage.getItem('theme') === 'dark') theme = 'dark';
} catch {
    // 브라우저가 저장소 접근을 제한해도 테마 전환은 가능합니다.
}

const renderTheme = () => {
    root.dataset.theme = theme;
    const label = theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
};
renderTheme();

themeToggle.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    renderTheme();
    try {
        localStorage.setItem('theme', theme);
    } catch {
        // 저장할 수 없다면 현재 탭에만 적용합니다.
    }
});

// 5. 화면에 20%가 들어온 구역은 한 번만 보여 줍니다.
if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting, intersectionRatio, boundingClientRect }) => {
            // 저장소 수가 많아 섹션이 화면의 5배보다 길어지는 경우도 처리합니다.
            const veryTall = boundingClientRect.height * REVEAL_RATIO >= window.innerHeight;
            if (!isIntersecting || (intersectionRatio < REVEAL_RATIO && !veryTall)) return;
            target.classList.remove('waiting');
            target.classList.add('show');
            observer.unobserve(target);
        });
    }, { threshold: [0, REVEAL_RATIO] });

    document.querySelectorAll('.reveal').forEach((section) => {
        section.classList.add('waiting');
        observer.observe(section);
    });
}

// 6. 연락 폼. 입력한 내용은 서버에 저장하지 않고 사용자의 메일 앱에 넘깁니다.
const form = document.querySelector('.contact-form');
const successMessage = form.querySelector('.success-message');
const mailDraft = form.querySelector('.mail-draft');
const contactAddress = document.querySelector('#contact-email').href;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const rules = {
    name: (value) => value ? '' : '이름을 입력해 주세요.',
    email: (value) => {
        if (!value) return '이메일을 입력해 주세요.';
        if (!EMAIL_PATTERN.test(value) || form.elements.email.validity.typeMismatch) {
            return '이메일 형식을 확인해 주세요. 예) name@example.com';
        }
        return '';
    },
    message: (value) => value ? '' : '메시지를 입력해 주세요.',
};

const checkField = (field) => {
    const error = rules[field.name](field.value.trim());
    const group = field.closest('.form-group');
    group.classList.toggle('invalid', Boolean(error));
    group.querySelector('.error-message').textContent = error;
    field.setAttribute('aria-invalid', String(Boolean(error)));
    return !error;
};

const clearDraft = () => {
    successMessage.textContent = '';
    mailDraft.hidden = true;
    mailDraft.removeAttribute('href');
};

form.addEventListener('input', (event) => {
    clearDraft();
    if (event.target.name in rules) checkField(event.target);
});

form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearDraft();
    const { name, email, message } = form.elements;
    const results = [name, email, message].map(checkField);
    if (!results.every(Boolean)) {
        form.querySelector('[aria-invalid="true"]').focus();
        return;
    }

    const sender = name.value.trim();
    const subject = '[포트폴리오] ' + sender + '님의 메시지';
    const body = message.value.trim() + '\r\n\r\n' + sender + '\r\n' + email.value.trim();
    mailDraft.href = contactAddress + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    mailDraft.hidden = false;
    successMessage.textContent = sender + '님, 작성이 완료됐어요. 메일 앱을 열어 전송을 마쳐 주세요.';
    form.reset();
    mailDraft.focus();
});
form.querySelector('[type="submit"]').disabled = false;

// 7. GitHub 저장소 목록. 기존 프로젝트는 내용을 짧게 소개하고, 새 저장소는 API 설명을 씁니다.
const projectList = document.querySelector('.project-list');
const projectTemplate = document.querySelector('#project-template');
const projectInfo = new Map([
    ['webpage', { icon: 'browser', intro: '화면 크기에 맞춰 배치가 바뀌고 GitHub 프로젝트를 불러오는 이 포트폴리오예요.' }],
    ['codyssey-mini-npu', { icon: 'chip', intro: '두 필터의 연산 점수를 비교해 십자와 X자 패턴을 구분하는 미니 NPU 시뮬레이터예요.' }],
    ['codyssey-python-quiz', { icon: 'quiz', intro: '파이썬 기초 문법을 복습하는 콘솔 퀴즈예요. 직접 만든 문제와 최고 점수를 저장해요.' }],
    ['codyssey', { icon: 'terminal', intro: '리눅스 명령어와 Git, Docker를 사용해 개발 환경을 구축한 과정을 정리했어요.' }],
]);

// 외부 데이터는 HTML로 해석하지 않고 텍스트로 넣습니다.
const createCard = ({ name, description, language }) => {
    const card = projectTemplate.content.firstElementChild.cloneNode(true);
    const info = projectInfo.get(name);
    card.dataset.symbol = info?.icon ?? 'folder';
    card.querySelector('use').setAttribute('href', '#' + card.dataset.symbol);
    card.querySelector('h3').textContent = name;
    card.querySelector('p').textContent = info?.intro || description || 'GitHub에서 프로젝트 파일을 확인해 보세요.';
    const tag = card.querySelector('.card-lang');
    tag.textContent = language || (name === 'webpage' ? 'HTML' : '기타');
    tag.dataset.language = tag.textContent;
    const link = card.querySelector('a');
    link.href = 'https://github.com/' + GITHUB_USER + '/' + encodeURIComponent(name);
    link.setAttribute('aria-label', name + ' GitHub에서 보기 (새 탭)');
    return card;
};

// 지역 변수 response는 요청 한 번에 쓰고, 상태 변수 projectState는 다음 갱신까지 화면에 필요한 값을 기억합니다.
// status와 repos를 함께 갱신하면 오류나 재시도 때 이전 목록이 남지 않습니다.
// 상태 변경은 setProjectState, 화면 표시는 renderProjects가 맡아 요청과 표시 로직을 따로 수정할 수 있습니다.
let projectState = { status: 'loading', repos: [] };

const renderProjects = () => {
    const { status, repos } = projectState;
    projectList.setAttribute('aria-busy', String(status === 'loading'));
    if (status === 'success') {
        projectList.replaceChildren(...repos.map(createCard));
        return;
    }

    const box = document.createElement('div');
    box.className = 'status';
    const message = document.createElement('p');
    if (status === 'loading') {
        const spinner = document.createElement('div');
        spinner.className = 'spinner';
        message.textContent = '프로젝트를 불러오고 있어요.';
        box.append(spinner, message);
    } else if (status === 'error') {
        message.textContent = '프로젝트를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'btn retry-btn';
        retry.textContent = '다시 시도';
        box.append(message, retry);
    } else {
        message.textContent = '아직 표시할 공개 프로젝트가 없어요.';
        box.append(message);
    }
    projectList.replaceChildren(box);
};

const setProjectState = (status, repos = []) => {
    projectState = { status, repos };
    renderProjects();
};

const fetchProjects = async () => {
    setProjectState('loading');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
        const url = 'https://api.github.com/users/' + GITHUB_USER + '/repos?sort=updated&per_page=100';
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('GitHub 요청 실패');
        const data = await response.json();
        const repos = data.filter((repo) => !repo.fork && !repo.private);
        setProjectState(repos.length ? 'success' : 'empty', repos);
    } catch {
        setProjectState('error');
    } finally {
        clearTimeout(timer);
    }
};

projectList.addEventListener('click', (event) => {
    if (event.target.closest('.retry-btn')) fetchProjects();
});
fetchProjects();
