const recommendations = {
  'first-draft': 'First Draft',
  'final-edit': 'Final Edit',
  'night-shift': 'Night Shift'
};

const result = document.querySelector('#finder-result');
const stage = document.querySelector('.candle-stage');
const choices = document.querySelectorAll('[data-pick]');
const ledSwitches = document.querySelectorAll('.led-switch');
const ritualCopy = {
  de: ['Zum Anzünden gedrückt halten', 'Zum Löschen loslassen', 'Duft ansehen', 'Öffne dein Dokument und schreib die erste Zeile.', 'Lies einen Absatz laut und kürze einen Satz.', 'Wähle die letzte Aufgabe für heute.', 'LED einschalten', 'LED ausschalten'],
  en: ['Hold to light', 'Release to extinguish', 'View scent', 'Open your document and write the first line.', 'Read a paragraph aloud and trim one sentence.', 'Choose your last task for tonight.', 'Turn LED on', 'Turn LED off'],
  ru: ['Удерживай, чтобы зажечь', 'Отпусти, чтобы погасить', 'Смотреть аромат', 'Открой документ и напиши первую строку.', 'Прочитай абзац вслух и сократи одно предложение.', 'Выбери последнее дело на сегодня.', 'Включить подсветку', 'Выключить подсветку'],
  uk: ['Утримуй, щоб запалити', 'Відпусти, щоб загасити', 'Переглянути аромат', 'Відкрий документ і напиши перший рядок.', 'Прочитай абзац уголос і скороти одне речення.', 'Обери останню справу на сьогодні.', 'Увімкнути підсвітку', 'Вимкнути підсвітку']
};
const stepIndex = {'first-draft': 3, 'final-edit': 4, 'night-shift': 5};
let scent = 'first-draft';
let lit = false;

function bindFlameHold(button, change) {
  let activeInput = null;
  let pulseTimer;

  function begin(input) {
    if (activeInput !== null) return;
    activeInput = input;
    change(true);
  }
  function release(input) {
    if (activeInput === null || input !== activeInput) return;
    clearTimeout(pulseTimer);
    activeInput = null;
    change(false);
  }

  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || activeInput !== null) return;
    button.setPointerCapture(event.pointerId);
    begin(event.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => release(event.pointerId));
  }
  button.addEventListener('contextmenu', event => event.preventDefault());
  button.addEventListener('keydown', event => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat) begin(event.key);
  });
  button.addEventListener('keyup', event => release(event.key));
  // Assistive devices can activate a button without a press/release pair.
  button.addEventListener('click', event => {
    if (event.detail !== 0 || activeInput !== null) return;
    begin('activation');
    pulseTimer = setTimeout(() => release('activation'), 1600);
  });
  const cancel = () => release(activeInput);
  button.addEventListener('blur', cancel);
  window.addEventListener('blur', cancel);
  window.addEventListener('pagehide', cancel);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel();
  });
}

// Coordinates refer to the 640-pixel image variants. The overlay uses the
// same centered cover crop as the photograph, including on narrow screens.
const photoScenes = [
  {selector: '.hero-visual', height: 426, wicks: [[236,117], [378,199], [507,128]], existing: [378,182,11,22]},
  {selector: '#first-draft .product-image', height: 640, wicks: [[320,170]]},
  {selector: '#final-edit .product-image', height: 640, wicks: [[321,171]]},
  {selector: '#night-shift .product-image', height: 640, wicks: [[321,197]], existing: [321,171,17,34]},
  {selector: '.modern-feature', height: 426, wicks: [[137,106], [313,224], [508,105]], existing: [313,205,12,24]}
];
const photoButtons = photoScenes.map(({selector, height, wicks, existing}, index) => {
  const panel = document.querySelector(selector);
  const photo = panel.querySelector('img');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'photo-switch';
  const fires = wicks.map(([x, y]) => `<g transform="translate(${x} ${y})">
    <g class="photo-fire"><circle r="35" fill="url(#glow-${index})"/>
    <path d="M0 1 C-13 0 -7 -19 1 -35 C2 -23 12 -3 3 0Z" fill="#ffb449"/>
    <path d="M0 0 C-6 -1 -4 -12 1 -22 C2 -13 7 -2 2 0Z" fill="#fff5ce"/></g></g>`).join('');
  let patch = '';
  if (existing) {
    const [x,y,rx,ry] = existing;
    patch = `<defs><radialGradient id="edge-${index}"><stop offset=".74" stop-color="white"/>
      <stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
      <mask id="patch-${index}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#edge-${index})"/></mask></defs>
      <g mask="url(#patch-${index})"><image x="${rx * 2}" width="640" height="${height}"/></g>`;
  }
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 640 ${height}" preserveAspectRatio="xMidYMid slice">
    <defs><radialGradient id="glow-${index}"><stop stop-color="#ffd488" stop-opacity=".85"/>
    <stop offset="1" stop-color="#ffad46" stop-opacity="0"/></radialGradient></defs>
    ${patch}${fires}</svg><span class="photo-action"></span>`;
  if (existing) {
    const matchPhoto = () => button.querySelector('image').setAttribute('href', photo.currentSrc || photo.src);
    photo.addEventListener('load', matchPhoto);
    if (photo.complete) matchPhoto();
  }
  panel.append(button);
  bindFlameHold(button, held => {
    button.classList.toggle('burning', held);
    updatePhotoLabel(button);
  });
  return button;
});

function updatePhotoLabel(button) {
  const words = ritualCopy[document.documentElement.lang];
  button.querySelector('.photo-action').textContent = words[button.classList.contains('burning') ? 1 : 0];
}

function renderRitual() {
  const words = ritualCopy[document.documentElement.lang];
  photoButtons.forEach(updatePhotoLabel);
  stage.hidden = false;
  stage.dataset.scent = scent;
  stage.classList.toggle('is-lit', lit);
  stage.querySelector('.jar-label em').textContent = recommendations[scent];
  stage.querySelector('.stage-action').textContent = words[lit ? 1 : 0];
  stage.setAttribute('aria-label', words[lit ? 1 : 0] + ' · ' + recommendations[scent]);
  choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.pick === scent)));
  const link = document.createElement('a');
  link.href = '#' + scent;
  link.textContent = words[2] + ' ↗';
  result.replaceChildren(document.createTextNode((lit ? words[stepIndex[scent]] : recommendations[scent]) + ' '), link);
  for (const button of ledSwitches) {
    button.hidden = false;
    button.querySelector('span').textContent = words[button.closest('.kid-image').classList.contains('led-on') ? 7 : 6];
  }
}

choices.forEach(button => button.addEventListener('click', () => {
  if (scent !== button.dataset.pick) lit = false;
  scent = button.dataset.pick;
  renderRitual();
}));
bindFlameHold(stage, held => {
  lit = held;
  renderRitual();
});
ledSwitches.forEach(button => button.addEventListener('click', () => {
  button.closest('.kid-image').classList.toggle('led-on');
  renderRitual();
}));

// The German page is the source copy. Each row keeps the other three languages together.
const copy = [
  ['.skip', 'Skip to content', 'Перейти к содержимому', 'Перейти до вмісту'],
  ['nav a[href="#idee"]', 'The idea', 'Идея', 'Ідея'],
  ['nav a[href="#duefte"]', 'Scents', 'Ароматы', 'Аромати'],
  ['nav a[href="#groessen"]', 'Sizes', 'Размеры', 'Розміри'],
  ['nav a[href="#modern"]', 'Modern', 'Современные', 'Сучасні'],
  ['nav a[href="#homework"]', 'Kids', 'Детям', 'Дітям'],
  ['nav a[href="#studio"]', 'Studio', 'Студия', 'Студія'],
  ['.header-link', 'Find your scent ↗', 'Найти аромат ↗', 'Знайти аромат ↗'],
  ['.hero .eyebrow', 'A small ritual for big tasks', 'Маленький ритуал для больших задач', 'Маленький ритуал для великих завдань'],
  ['h1', 'Light the<br><em>beginning</em>.', 'Зажги<br><em>начало</em>.', 'Запали<br><em>початок</em>.'],
  ['.hero-lead', 'The deadline is coming. Motivation missed the train. Deadline Candle makes the first step visible: light the candle, choose a task, begin.', 'Дедлайн приближается. Мотивация опоздала на поезд. Deadline Candle помогает обозначить первый шаг: зажги свечу, выбери задачу и начни.', 'Дедлайн наближається. Мотивація запізнилася на потяг. Deadline Candle допомагає позначити перший крок: запали свічку, обери завдання й почни.'],
  ['.hero-actions .button', 'Explore the collection ↗', 'Смотреть коллекцию ↗', 'Переглянути колекцію ↗'],
  ['.hero-actions .text-link:not(.homework-link)', 'Light a candle ↘', 'Зажечь свечу ↘', 'Запалити свічку ↘'],
  ['.homework-link', 'See Homework Hero ↘', 'Смотреть Homework Hero ↘', 'Переглянути Homework Hero ↘'],
  ['.hero-note', 'Three scent ideas. Three sizes. One generous helping of “I’m starting now.”', 'Три аромата. Три размера. И большая порция «я начинаю прямо сейчас».', 'Три аромати. Три розміри. І велика порція «я починаю просто зараз».'],
  ['.visual-tag', 'The deadline will not wait.<br>You can still take a breath.', 'Дедлайн не подождёт.<br>А вдохнуть всё-таки можно.', 'Дедлайн не зачекає.<br>А вдихнути все ж можна.'],
  ['.ticker span:nth-of-type(1)', 'FOR THE FIRST SENTENCE', 'ДЛЯ ПЕРВОЙ СТРОКИ', 'ДЛЯ ПЕРШОГО РЕЧЕННЯ'],
  ['.ticker span:nth-of-type(2)', 'FOR THE FINAL EDIT', 'ДЛЯ ПОСЛЕДНЕЙ ПРАВКИ', 'ДЛЯ ОСТАННЬОЇ ПРАВКИ'],
  ['.ticker span:nth-of-type(3)', 'FOR SUBMISSION DAY', 'ДЛЯ ДНЯ СДАЧИ', 'ДЛЯ ДНЯ ЗДАЧІ'],
  ['#idee .eyebrow', 'The idea', 'Идея', 'Ідея'],
  ['#idee h2', 'A start signal that sits on your desk.', 'Сигнал к началу прямо на столе.', 'Сигнал до початку просто на столі.'],
  ['#idee .prose p:nth-child(1)', 'Sometimes the task is clear, but the beginning is not. Deadline Candle gives that moment a simple ritual. Decide what to work on, light the candle and take one manageable step.', 'Иногда задача понятна, а начать трудно. Deadline Candle предлагает простой ритуал: выбери задачу, зажги свечу и сделай один посильный шаг.', 'Іноді завдання зрозуміле, а почати важко. Deadline Candle пропонує простий ритуал: обери завдання, запали свічку й зроби один посильний крок.'],
  ['#idee .prose p:nth-child(2)', 'The scent sets the mood. The light marks the start. You still do the work. Yes, even the footnotes.', 'Аромат создаёт атмосферу. Свет обозначает начало. Работу всё равно делаешь ты. Да, даже сноски.', 'Аромат створює атмосферу. Світло позначає початок. Роботу все одно виконуєш ти. Так, навіть примітки.'],
  ['#idee .text-link', 'How the ritual works ↘', 'Как устроен ритуал ↘', 'Як працює ритуал ↘'],
  ['.audience .eyebrow', 'Who is it for?', 'Для кого?', 'Для кого?'],
  ['#audience-title', 'For people with “due Friday” on the calendar.', 'Для тех, у кого в календаре «сдать до пятницы».', 'Для тих, у кого в календарі «здати до п’ятниці».'],
  ['.audience-grid article:nth-child(1) h3', 'Students & learners', 'Студенты и учащиеся', 'Студенти й учні'],
  ['.audience-grid article:nth-child(1) p', 'For essays, exam prep and the sentence that has been “coming in a minute” for 40 minutes.', 'Для курсовых, подготовки к экзаменам и строки, которая уже 40 минут «вот-вот появится».', 'Для курсових, підготовки до іспитів і рядка, який уже 40 хвилин «ось-ось з’явиться».'],
  ['.audience-grid article:nth-child(2) h3', 'Creatives & freelancers', 'Творческие люди и фрилансеры', 'Творчі люди й фрилансери'],
  ['.audience-grid article:nth-child(2) p', 'For drafts, presentations and projects that feel smaller once you begin.', 'Для черновиков, презентаций и проектов, которые становятся проще после первого шага.', 'Для чернеток, презентацій і проєктів, що стають простішими після першого кроку.'],
  ['.audience-grid article:nth-child(3) h3', 'Teams & offices', 'Команды и офисы', 'Команди й офіси'],
  ['.audience-grid article:nth-child(3) p', 'For focused work, shared deadlines and a gift with a wink.', 'Для сосредоточенной работы, общих дедлайнов и подарка с улыбкой.', 'Для зосередженої роботи, спільних дедлайнів і подарунка з усмішкою.'],
  ['.audience-grid article:nth-child(4) h3', 'Families', 'Семьи', 'Родини'],
  ['.audience-grid article:nth-child(4) p', 'For homework, there are two planned flameless LED versions: Homework Hero Mini and Homework Hero Study. An adult guides the ritual.', 'Для домашних заданий задуманы две LED-версии без открытого огня: Homework Hero Mini и Homework Hero Study. Ритуал проходит со взрослым.', 'Для домашніх завдань заплановано дві LED-версії без відкритого вогню: Homework Hero Mini та Homework Hero Study. Ритуал відбувається з дорослим.'],
  ['.collection .eyebrow', 'The scent collection', 'Коллекция ароматов', 'Колекція ароматів'],
  ['#collection-title', 'A different mood for every phase.', 'Своё настроение для каждого этапа.', 'Свій настрій для кожного етапу.'],
  ['.collection .section-heading>p', 'Three scent concepts for different work moments. These compositions are part of the product idea.', 'Три концепции ароматов для разных этапов работы. Их состав — часть идеи продукта.', 'Три концепції ароматів для різних етапів роботи. Їхній склад — частина ідеї продукту.'],
  ['#first-draft .image-label', '01 / The beginning', '01 / Начало', '01 / Початок'],
  ['#first-draft .product-top span', 'Fresh · light', 'Свежий · лёгкий', 'Свіжий · легкий'],
  ['#first-draft p:nth-of-type(1)', 'Bergamot, fig leaf and cedarwood. For blank pages, new ideas and the courage to write a messy first version.', 'Бергамот, лист инжира и кедр. Для чистого листа, новых идей и смелости написать несовершенный черновик.', 'Бергамот, лист інжиру й кедр. Для чистого аркуша, нових ідей і сміливості написати недосконалу чернетку.'],
  ['#first-draft .microcopy', 'Best for: “I will just write the title.”', 'Для момента: «Я только напишу заголовок».', 'Для моменту: «Я лише напишу заголовок».'],
  ['#final-edit .image-label', '02 / The details', '02 / Детали', '02 / Деталі'],
  ['#final-edit .product-top span', 'Clear · green', 'Ясный · зелёный', 'Ясний · зелений'],
  ['#final-edit p:nth-of-type(1)', 'Green tea, sage and lime zest. For revisions, clear thinking and that final comma.', 'Зелёный чай, шалфей и цедра лайма. Для правок, ясных мыслей и последней запятой.', 'Зелений чай, шавлія й цедра лайма. Для правок, ясних думок і останньої коми.'],
  ['#final-edit .microcopy', 'Best for: “Just one last read-through.”', 'Для момента: «Только ещё раз перечитаю».', 'Для моменту: «Лише ще раз перечитаю».'],
  ['#night-shift .image-label', '03 / The late shift', '03 / Поздняя смена', '03 / Пізня зміна'],
  ['#night-shift .product-top span', 'Warm · spicy', 'Тёплый · пряный', 'Теплий · пряний'],
  ['#night-shift p:nth-of-type(1)', 'Black pepper, tonka bean and sandalwood. For the quiet hour when the world is offline and your document is finally open.', 'Чёрный перец, бобы тонка и сандал. Для тихого часа, когда мир уже офлайн, а твой документ наконец открыт.', 'Чорний перець, боби тонка й сандал. Для тихої години, коли світ уже офлайн, а твій документ нарешті відкритий.'],
  ['#night-shift .microcopy', 'Best for: “I am surprisingly still awake.”', 'Для момента: «Я неожиданно ещё не сплю».', 'Для моменту: «Я несподівано ще не сплю».'],
  ['.modern .eyebrow', 'New thinking · Modern Collection', 'Новый взгляд · Современная коллекция', 'Новий погляд · Сучасна колекція'],
  ['#modern-title', 'Same mission. New look.', 'Та же идея. Новый облик.', 'Та сама ідея. Новий вигляд.'],
  ['.modern-heading>div>p:last-child', 'Prefer clean shapes and bold colors? Our three scent ideas also come as a modern ceramic line in this concept. Choose a candle that fits your desk and your personality.', 'Любите чёткие формы и яркие цвета? В этой концепции три аромата представлены и в современной керамической линейке. Выбирайте вариант для своего стола и настроения.', 'Любите чіткі форми та яскраві кольори? У цій концепції три аромати представлені й у сучасній керамічній лінійці. Обирайте варіант для свого столу й настрою.'],
  ['.modern-stamp', 'CLASSIC<br><span>+ MODERN</span>', 'КЛАССИКА<br><span>+ МОДЕРН</span>', 'КЛАСИКА<br><span>+ МОДЕРН</span>'],
  ['.modern-heading .text-link', 'Compare scents ↗', 'Сравнить ароматы ↗', 'Порівняти аромати ↗'],
  ['.modern-options article:nth-child(1) p', 'Ribbed apricot ceramic for fresh ideas and a confident beginning.', 'Рельефная абрикосовая керамика для свежих идей и уверенного начала.', 'Рельєфна абрикосова кераміка для свіжих ідей та впевненого початку.'],
  ['.modern-options article:nth-child(2) p', 'Calm sage green for the moment when every detail counts.', 'Спокойный шалфейный оттенок для момента, когда важна каждая деталь.', 'Спокійний шавлієвий відтінок для моменту, коли важлива кожна деталь.'],
  ['.modern-options article:nth-child(3) p', 'Geometric midnight blue for late hours and big plans.', 'Геометрический тёмно-синий для поздних часов и больших планов.', 'Геометричний темно-синій для пізніх годин і великих планів.'],
  ['.concept-note', 'The Studio vessels are design concepts. Materials, dimensions and availability are still to be determined.', 'Сосуды Studio — дизайн-концепция. Материалы, размеры и наличие пока не определены.', 'Посудини Studio — дизайн-концепція. Матеріали, розміри й наявність поки не визначені.'],
  ['.finder .eyebrow', 'Quick scent finder', 'Быстрый подбор аромата', 'Швидкий підбір аромату'],
  ['#finder-title', 'Where are you right now?', 'На каком ты этапе?', 'На якому ти етапі?'],
  ['.finder>div:first-child>p:last-child', 'Choose your work phase. We will suggest a matching scent idea.', 'Выбери этап работы, и мы предложим подходящий аромат.', 'Обери етап роботи, і ми запропонуємо відповідний аромат.'],
  ['[data-pick="first-draft"]', 'I need to start', 'Мне нужно начать', 'Мені треба почати'],
  ['[data-pick="final-edit"]', 'I am polishing', 'Я вношу правки', 'Я вношу правки'],
  ['[data-pick="night-shift"]', 'It is getting late', 'Уже поздно', 'Уже пізно'],
  ['.sizes .eyebrow', 'Size ideas', 'Идеи размеров', 'Ідеї розмірів'],
  ['#sizes-title', 'How big is your deadline?', 'Насколько большой твой дедлайн?', 'Наскільки великий твій дедлайн?'],
  ['.sizes .section-heading>p:last-child', 'From a short focus moment to a big project. These sizes are concepts without fixed dimensions or burn times yet.', 'От короткого рабочего момента до большого проекта. Размеры пока концептуальные, без точных объёмов и времени горения.', 'Від короткого робочого моменту до великого проєкту. Розміри поки концептуальні, без точних об’ємів і часу горіння.'],
  ['.size-grid article:nth-child(1) h3', 'Mini', 'Мини', 'Міні'],
  ['.size-grid article:nth-child(1) p', 'For a small beginning and a compact desk.', 'Для небольшого начала и маленького стола.', 'Для невеликого початку й компактного столу.'],
  ['.size-grid article:nth-child(1) span', '“Just this one email.”', '«Только это одно письмо».', '«Лише цей один лист».'],
  ['.size-grid article:nth-child(2) h3', 'Large', 'Большая', 'Велика'],
  ['.size-grid article:nth-child(2) p', 'For the work session when you really want to make progress.', 'Для рабочего сеанса, когда хочется заметно продвинуться.', 'Для робочого сеансу, коли хочеться відчутно просунутися.'],
  ['.size-grid article:nth-child(2) span', '“Today I will finish the chapter.”', '«Сегодня закончу главу».', '«Сьогодні закінчу розділ».'],
  ['.size-grid article:nth-child(3) p', 'For big deadlines and projects with a surprising number of sub-tasks.', 'Для больших дедлайнов и проектов с удивительным числом подпунктов.', 'Для великих дедлайнів і проєктів із дивовижною кількістю підпунктів.'],
  ['.size-grid article:nth-child(3) span', '“Due tomorrow? Interesting.”', '«Сдавать завтра? Интересно».', '«Здавати завтра? Цікаво».'],
  ['.ritual .eyebrow', 'The ritual', 'Ритуал', 'Ритуал'],
  ['#ritual-title', 'Three steps. Then get going.', 'Три шага. И за дело.', 'Три кроки. І до справи.'],
  ['.ritual li:nth-child(1) h3', 'Make the task smaller', 'Уменьши задачу', 'Зменш завдання'],
  ['.ritual li:nth-child(1) p', 'Write down one concrete next step. A paragraph beats a vague “everything”.', 'Запиши один конкретный шаг. Один абзац лучше расплывчатого «сделать всё».', 'Запиши один конкретний крок. Один абзац кращий за розмите «зробити все».'],
  ['.ritual li:nth-child(2) h3', 'Light the candle', 'Зажги свечу', 'Запали свічку'],
  ['.ritual li:nth-child(2) p', 'Place it safely on a heat-resistant surface, away from paper. Your focus time starts now.', 'Поставь её на жаропрочную поверхность подальше от бумаги. Время сосредоточиться.', 'Постав її на жаростійку поверхню подалі від паперу. Час зосередитися.'],
  ['.ritual li:nth-child(3) h3', 'Capture your progress', 'Зафиксируй прогресс', 'Зафіксуй прогрес'],
  ['.ritual li:nth-child(3) p', 'Note where to continue. Extinguish the flame before leaving the room.', 'Отметь, с чего продолжишь. Погаси пламя, прежде чем уйти.', 'Занотуй, із чого продовжиш. Загаси полум’я, перш ніж піти.'],
  ['.kids .eyebrow', 'For families · planned LED editions', 'Для семей · планируемые LED-версии', 'Для родин · заплановані LED-версії'],
  ['#kids-title', 'Homework has deadlines too.', 'У домашних заданий тоже есть дедлайны.', 'У домашніх завдань теж є дедлайни.'],
  ['.kids .section-heading>p:last-child', 'For children, we are planning light instead of flame. Two small study companions make starting more playful. An adult guides the ritual and helps break the task into smaller steps.', 'Для детей мы задумали свет без пламени. Два весёлых помощника делают начало игры приятнее. Взрослый помогает разделить задание на маленькие шаги.', 'Для дітей ми задумали світло без полум’я. Два веселі помічники роблять початок навчання цікавішим. Дорослий допомагає розділити завдання на маленькі кроки.'],
  ['.junior .eyebrow', 'Primary school · small missions', 'Начальная школа · мини-миссии', 'Початкова школа · міні-місії'],
  ['.junior .kid-copy p:nth-of-type(1)', 'A cheerful light for short tasks. The child picks a mini mission with an adult, switches on the light and celebrates the first checkmark.', 'Весёлый свет для коротких заданий. Ребёнок вместе со взрослым выбирает мини-миссию, включает свет и радуется первой галочке.', 'Веселе світло для коротких завдань. Дитина разом із дорослим обирає міні-місію, вмикає світло й радіє першій позначці.'],
  ['.junior .microcopy', '“Just five minutes” counts as a start.', '«Всего пять минут» — уже начало.', '«Лише п’ять хвилин» — уже початок.'],
  ['.older .eyebrow', 'Older kids · Study Mode', 'Старшие школьники · режим учёбы', 'Старші школярі · режим навчання'],
  ['.older .kid-copy p:nth-of-type(1)', 'A light for study plans, presentations and longer tasks. Set a goal, start a study round and see your progress afterwards.', 'Свет для учебных планов, докладов и длинных заданий. Поставь цель, начни учебный раунд и увидь результат.', 'Світло для навчальних планів, доповідей і довших завдань. Постав мету, почни навчальний раунд і побач результат.'],
  ['.older .microcopy', 'It still will not do the homework for you.', 'Домашнее задание оно всё равно не сделает.', 'Домашнє завдання воно все одно не зробить.'],
  ['.junior .mission strong', 'Today I can do', 'Сегодня я смогу', 'Сьогодні я зможу'],
  ['.junior .mission span:nth-of-type(1)', '✓ choose one task', '✓ выбрать одно задание', '✓ обрати одне завдання'],
  ['.junior .mission span:nth-of-type(2)', '✓ take one small step', '✓ сделать один маленький шаг', '✓ зробити один маленький крок'],
  ['.junior .mission span:nth-of-type(3)', '☆ break earned!', '☆ перерыв заслужен!', '☆ перерву заслужено!'],
  ['.older .mission strong', 'Study Mode', 'Режим учёбы', 'Режим навчання'],
  ['.older .mission span:nth-of-type(1)', '01 Choose a goal', '01 Выбери цель', '01 Обери мету'],
  ['.older .mission span:nth-of-type(2)', '02 Start focus time', '02 Начни время концентрации', '02 Почни час зосередження'],
  ['.older .mission span:nth-of-type(3)', '03 Check your progress', '03 Отметь прогресс', '03 Познач прогрес'],
  ['.about .eyebrow', 'Who is behind it?', 'Кто за этим стоит?', 'Хто за цим стоїть?'],
  ['.about h2', 'Deadline Candle Studio', 'Deadline Candle Studio', 'Deadline Candle Studio'],
  ['.about .prose p:nth-child(1)', 'Deadline Candle Studio is the fictional brand behind this design project. The idea combines scent, humor and an intentional work ritual. This portfolio shows how a range, a product story and a merchant presence could work together.', 'Deadline Candle Studio — вымышленный бренд этого дизайн-проекта. Идея соединяет аромат, юмор и осознанный рабочий ритуал. Сайт показывает, как могут работать вместе ассортимент, история продукта и образ продавца.', 'Deadline Candle Studio — вигаданий бренд цього дизайн-проєкту. Ідея поєднує аромат, гумор і свідомий робочий ритуал. Сайт показує, як можуть працювати разом асортимент, історія продукту й образ продавця.'],
  ['.about .prose p:nth-child(2)', 'There is currently no shop, fixed pricing or real merchant information. The product images and scent notes visualize the concept.', 'Пока нет магазина, фиксированных цен и данных реального продавца. Изображения и описания ароматов визуализируют концепцию.', 'Поки немає магазину, фіксованих цін і даних реального продавця. Зображення й описи ароматів візуалізують концепцію.'],
  ['.faq .eyebrow', 'Good to know', 'Полезно знать', 'Корисно знати'],
  ['#faq-title', 'Questions before you catch fire.', 'Вопросы, прежде чем загореться.', 'Запитання, перш ніж загорітися.'],
  ['.faq details:nth-child(1) summary', 'Will a candle replace my to-do list?', 'Свеча заменит список дел?', 'Свічка замінить список справ?'],
  ['.faq details:nth-child(1) p', 'Sadly, no. It can be a deliberate start signal. One small, clear task helps you begin.', 'Увы, нет. Она может стать сигналом к началу. Маленькая и понятная задача помогает приступить.', 'На жаль, ні. Вона може стати сигналом до початку. Маленьке й зрозуміле завдання допомагає розпочати.'],
  ['.faq details:nth-child(2) summary', 'Can I buy the candles yet?', 'Свечи уже можно купить?', 'Свічки вже можна купити?'],
  ['.faq details:nth-child(2) p', 'Deadline Candle is currently a product and website concept. Prices, materials, availability and a real merchant are still to be determined.', 'Deadline Candle пока только концепция продукта и сайта. Цены, материалы, наличие и реальный продавец ещё не определены.', 'Deadline Candle поки лише концепція продукту й сайту. Ціни, матеріали, наявність і реальний продавець ще не визначені.'],
  ['.faq details:nth-child(3) summary', 'Is Homework Hero a real candle?', 'Homework Hero — настоящая свеча?', 'Homework Hero — справжня свічка?'],
  ['.faq details:nth-child(3) p', 'Both planned children’s editions are flameless LED lights. An adult guides the homework ritual.', 'Обе планируемые детские версии — LED-светильники без открытого огня. Ритуал с домашним заданием сопровождает взрослый.', 'Обидві заплановані дитячі версії — LED-світильники без відкритого вогню. Ритуал із домашнім завданням супроводжує дорослий.'],
  ['.faq details:nth-child(4) summary', 'How should I use a scented candle safely?', 'Как безопасно пользоваться ароматической свечой?', 'Як безпечно користуватися ароматичною свічкою?'],
  ['.faq details:nth-child(4) p', 'Use it on a heat-resistant surface, keep it away from anything flammable and never leave it burning unattended. The children’s concept uses LED light.', 'Ставьте свечу на жаропрочную поверхность, держите вдали от горючих вещей и не оставляйте без присмотра. Для детей предусмотрен LED-свет.', 'Ставте свічку на жаростійку поверхню, тримайте подалі від горючих речей і не залишайте без нагляду. Для дітей передбачено LED-світло.'],
  ['.closing .eyebrow', 'Ready for the first line?', 'Готов к первой строке?', 'Готовий до першого рядка?'],
  ['.closing h2', 'The beginning is the best part.<br><em>Almost.</em>', 'Начало — лучшая часть.<br><em>Почти.</em>', 'Початок — найкраща частина.<br><em>Майже.</em>'],
  ['.closing .button', 'Choose a scent idea ↗', 'Выбрать аромат ↗', 'Обрати аромат ↗'],
  ['footer>div:first-child p', 'A concept for everyone who meant to start ages ago.', 'Концепция для всех, кто давно собирался начать.', 'Концепція для всіх, хто давно збирався почати.'],
  ['footer>div:nth-child(2) strong', 'Explore', 'Разделы', 'Розділи'],
  ['footer>div:nth-child(2) a:nth-of-type(1)', 'The idea', 'Идея', 'Ідея'],
  ['footer>div:nth-child(2) a:nth-of-type(2)', 'Scents', 'Ароматы', 'Аромати'],
  ['footer>div:nth-child(2) a:nth-of-type(3)', 'Sizes', 'Размеры', 'Розміри'],
  ['footer>div:nth-child(3) strong', 'Project status', 'Статус проекта', 'Статус проєкту'],
  ['footer>div:nth-child(3) p:nth-of-type(1)', 'Design study · fictional merchant', 'Дизайн-проект · вымышленный продавец', 'Дизайн-проєкт · вигаданий продавець'],
  ['footer>div:nth-child(3) p:nth-of-type(2)', 'Product photos are concept visuals.', 'Фото товаров — визуализация концепции.', 'Фото товарів — візуалізація концепції.'],
  ['footer small', '© 2026 Deadline Candle Studio · Concept', '© 2026 Deadline Candle Studio · Концепция', '© 2026 Deadline Candle Studio · Концепція']
];

const originals = copy.map(([selector]) => document.querySelector(selector)?.innerHTML);
const descriptions = {
  de: 'Deadline Candle ist ein Duftkerzen-Konzept für den Moment, in dem aus später endlich jetzt wird. Entdecke Düfte, Größen und das Ritual dahinter.',
  en: 'Deadline Candle is a scented candle concept for the moment when later finally becomes now. Explore scents, sizes and the ritual behind them.',
  ru: 'Deadline Candle — концепция ароматических свечей для момента, когда «потом» становится «сейчас». Ароматы, размеры и рабочий ритуал.',
  uk: 'Deadline Candle — концепція ароматичних свічок для моменту, коли «потім» стає «зараз». Аромати, розміри й робочий ритуал.'
};
function setLanguage(language) {
  document.documentElement.lang = language;
  copy.forEach(([selector, en, ru, uk], index) => {
    const element = document.querySelector(selector);
    if (!element) return;
    if (language === 'de') element.innerHTML = originals[index];
    else {
      const value = {en, ru, uk}[language];
      if (value.includes('<br>') || value.includes('<em>')) element.innerHTML = value;
      else element.textContent = value;
    }
  });
  document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
  document.querySelector('meta[name="description"]').content = descriptions[language];
  document.title = `Deadline Candle — ${ {de:'Duftkerzen für Studium und kreative Arbeit',en:'Scented candles for study and creative work',ru:'Ароматические свечи для учёбы и творчества',uk:'Ароматичні свічки для навчання та творчості'}[language]}`;
  renderRitual();
  setAccessibleLanguage(language);
  try { localStorage.setItem('deadline-candle-language', language); } catch {}
}
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.lang)));
let savedLanguage = 'de';
try { savedLanguage = localStorage.getItem('deadline-candle-language') || 'de'; } catch {}

const accessibleCopy = {
  en: {
    '.language': ['aria-label', 'Choose language'],
    '.site-header .brand': ['aria-label', 'Deadline Candle, back to top'],
    'nav': ['aria-label', 'Main navigation'],
    '.hero-visual img': ['alt', 'Three amber candle jars on a warmly lit desk'],
    '#first-draft img': ['alt', 'First Draft candle with fig leaves and bergamot'],
    '#final-edit img': ['alt', 'Final Edit candle with sage, tea and lime'],
    '.modern-feature img': ['alt', 'Three modern candles in apricot, sage green and midnight blue ceramic vessels'],
    '#night-shift img': ['alt', 'Night Shift candle with warm light, tonka beans and pepper'],
    '.junior .kid-image img': ['alt', 'Colorful Homework Hero Mini LED light shaped like a friendly rocket on a primary school desk'],
    '.older .kid-image img': ['alt', 'Modern purple and turquoise Homework Hero Study LED light on an older student’s desk'],
    '.choice-row': ['aria-label', 'Choose your work phase']
  },
  ru: {
    '.language': ['aria-label', 'Выбрать язык'],
    '.site-header .brand': ['aria-label', 'Deadline Candle, к началу страницы'],
    'nav': ['aria-label', 'Главное меню'],
    '.hero-visual img': ['alt', 'Три янтарные свечи на столе в тёплом свете'],
    '#first-draft img': ['alt', 'Свеча First Draft с листьями инжира и бергамотом'],
    '#final-edit img': ['alt', 'Свеча Final Edit с шалфеем, чаем и лаймом'],
    '.modern-feature img': ['alt', 'Три современные свечи в абрикосовой, шалфейной и тёмно-синей керамике'],
    '#night-shift img': ['alt', 'Свеча Night Shift с бобами тонка и перцем'],
    '.junior .kid-image img': ['alt', 'Цветной светильник Homework Hero Mini в форме дружелюбной ракеты на столе младшего школьника'],
    '.older .kid-image img': ['alt', 'Современный сиренево-бирюзовый LED-светильник Homework Hero Study на столе старшего школьника'],
    '.choice-row': ['aria-label', 'Выбрать этап работы']
  },
  uk: {
    '.language': ['aria-label', 'Обрати мову'],
    '.site-header .brand': ['aria-label', 'Deadline Candle, на початок сторінки'],
    'nav': ['aria-label', 'Головне меню'],
    '.hero-visual img': ['alt', 'Три бурштинові свічки на столі в теплому світлі'],
    '#first-draft img': ['alt', 'Свічка First Draft з листям інжиру й бергамотом'],
    '#final-edit img': ['alt', 'Свічка Final Edit із шавлією, чаєм і лаймом'],
    '.modern-feature img': ['alt', 'Три сучасні свічки в абрикосовій, шавлієвій і темно-синій кераміці'],
    '#night-shift img': ['alt', 'Свічка Night Shift із бобами тонка й перцем'],
    '.junior .kid-image img': ['alt', 'Кольоровий світильник Homework Hero Mini у формі привітної ракети на столі молодшого школяра'],
    '.older .kid-image img': ['alt', 'Сучасний бузково-бірюзовий LED-світильник Homework Hero Study на столі старшого школяра'],
    '.choice-row': ['aria-label', 'Обрати етап роботи']
  }
};
const originalAttributes = Object.fromEntries(Object.entries(accessibleCopy.en).map(([selector, [attribute]]) => [selector, document.querySelector(selector)?.getAttribute(attribute)]));
function setAccessibleLanguage(language) {
  for (const [selector, [attribute]] of Object.entries(accessibleCopy.en)) {
    const value = language === 'de' ? originalAttributes[selector] : accessibleCopy[language][selector][1];
    document.querySelector(selector)?.setAttribute(attribute, value);
  }
}
setLanguage(['de','en','ru','uk'].includes(savedLanguage) ? savedLanguage : 'de');
