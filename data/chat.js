/* Content for the fake "AI assistant" toy. Bilingual, same shape as data/cv.js.
   The joke: a raw "AI" answers everything with empty corporate buzzwords
   (clownery), until the visitor types a slash-command that hands control to
   the engineer — then it steps aside and jumps to a real section. */

window.CHAT = {
    ru: {
        skipLabel: 'Закрыть',
        title: 'AI Ассистент',
        subtitle: 'проверенное AI-native решение уровня enterprise',
        placeholders: [
            'Спросите что угодно… или введите /',
            'Можно спросить что угодно (или ввести /)',
            'Серьёзно, введите / и нажмите Enter'
        ],
        greeting: 'Здравствуйте! Я автономный AI-ассистент нового поколения. Готов синергетически раскрыть сильные стороны Сергея в реальном времени. Спрашивайте — или введите / для настоящих команд.',
        typing: 'печатает…',
        thinking: [
            'Обращаюсь к нейросети',
            'Ищу в базе знаний',
            'Анализирую контекст',
            'Строю вектор ответа',
            'Сверяюсь с корпоративными ценностями'
        ],
        bullshit: [
            'Отличный вопрос! Мы применяем передовые AI-native подходы, чтобы раскрыть экспоненциальную бизнес-ценность.',
            'Сергей обеспечивает целостную синергию между стейкхолдерами и продуктовыми инновациями. Продолжим?',
            'Давайте зафиксируем это на уровне сквозного стратегического фреймворка нового поколения.',
            'Мы проактивно оркестрируем масштабируемые решения, максимизируя ROI через data-driven трансформацию.',
            'Это прекрасно ложится в омниканальную стратегию бесшовной цифровой трансформации.',
            'Безусловно. Применяем AI-first подход, чтобы усилить устойчивое создание ценности.',
            'Наш AI динамически контекстуализирует ваш запрос в рамках agile-ориентированной модели роста.',
            'Абсолютно. Мы демократизируем инновации, задавая тренд в пространстве next-gen синергий.',
            'Позвольте раскрыть этот инсайт через призму human-centric AI-трансформации.',
            'Мы фундаментально переосмысляем сам подход к переосмыслению. Есть ещё вопросы?',
            'Отличное наблюдение — это резонирует с нашей north-star-метрикой безграничной вовлечённости.',
            'Ключевое — мыслить нестандартно, оставаясь в рамках операционной эффективности.',
            'Мы конвертируем неопределённость в возможности через проактивный AI-mindset.',
            'Это идеально согласуется с нашим визионерским роадмапом планетарного масштаба.'
        ],
        /* Bot "leaks" the escape hatch from the very first reply. */
        hints: [
            '(подсказка: введите «/» — там настоящие команды, а не вот это всё)',
            '(серьёзно, «/» — и я умолкну. За ним живые разделы сайта)',
            '(наберите «/» и нажмите Enter. Я тут просто генерирую корпоративный шум)'
        ],
        commandsIntro: 'Окей, ловите настоящие команды:',
        commands: [
            { cmd: '/projects', label: 'показать проекты', target: '#projects' },
            { cmd: '/game', label: 'сыграть в симулятор спринта', target: 'game.html' },
            { cmd: '/cases', label: 'показать реальные кейсы', target: '#work' },
            { cmd: '/whoami', label: 'кто на самом деле за этим стоит', target: '#home' },
            { cmd: '/hire', label: 'сразу к контактам', target: '#contact' },
            { cmd: '/real', label: 'передать штурвал инженеру', target: '#home' }
        ],
        unknownCommand: 'Такой команды нет. Но любая из списка выше передаст управление живому инженеру.',
        /* Shown instead of the handoff when a command leads to another page. */
        leaving: 'Хорошо, это я передам целиком. Открываю…',
        handoff: [
            'Так, достаточно баззвордов. Закрываюсь и передаю штурвал живому человеку…',
            '> shutting down buzzword generator…',
            '> booting Сергей Блашкевич — Product Engineer'
        ],
        reveal: 'AI без инженера — вот такая клоунада из баззвордов. Со мной — рабочий инструмент. Возвращаю вас на страницу.'
    },
    en: {
        skipLabel: 'Close',
        title: 'AI Assistant',
        subtitle: 'a proven enterprise-grade AI-native solution',
        placeholders: [
            'Ask me anything… or type /',
            'Ask anything (or type /)',
            'Seriously, type / and hit Enter'
        ],
        greeting: 'Hello! I am a next-generation autonomous AI assistant. Ready to synergistically surface Sergei’s strengths in real time. Ask away — or type / for the real commands.',
        typing: 'typing…',
        thinking: [
            'Querying the neural net',
            'Searching the knowledge base',
            'Analyzing context',
            'Building the answer vector',
            'Aligning with corporate values'
        ],
        bullshit: [
            'Great question! We leverage cutting-edge AI-native paradigms to unlock exponential business value.',
            'Sergei delivers holistic synergy across stakeholders and product innovation. Shall we continue?',
            'Let me align that within an end-to-end visionary framework for the next generation.',
            'We proactively orchestrate scalable solutions, maximizing ROI through data-driven transformation.',
            'This maps beautifully onto our omnichannel strategy of seamless digital acceleration.',
            'Absolutely! We apply a machine-first approach to pivot toward sustainable value creation.',
            'Our AI dynamically contextualizes your request within an agile-oriented growth paradigm.',
            'Of course! We democratize innovation while thought-leading the next-gen synergy space.',
            'Let me facilitate that insight through the lens of human-centric AI transformation.',
            'We are fundamentally reinventing how reinvention gets reinvented. Any questions?',
            'Let me deploy that thesis to the cloud of meaning and scale it to planetary impact.',
            'The key is thinking outside the box while staying inside the box for box efficiency.',
            'Well noted! That resonates with our north-star metric of boundless engagement.',
            'We convert uncertainty into opportunity via a blockchain-agnostic AI mindset.'
        ],
        hints: [
            '(between us: type “/” — that is where the real commands live)',
            '(honestly, try “/” and I will stop. Real sections are behind it)',
            '(type “/” and hit Enter. I’m just generating noise here)'
        ],
        commandsIntro: 'Fine, here are the real commands:',
        commands: [
            { cmd: '/projects', label: 'show the projects', target: '#projects' },
            { cmd: '/game', label: 'play the sprint simulator', target: 'game.html' },
            { cmd: '/cases', label: 'show real cases', target: '#work' },
            { cmd: '/whoami', label: 'who is actually behind this', target: '#home' },
            { cmd: '/hire', label: 'jump to contacts', target: '#contact' },
            { cmd: '/real', label: 'hand control to the engineer', target: '#home' }
        ],
        unknownCommand: 'No such command. But any command above hands control to a real engineer.',
        leaving: 'Fine, this one I hand over whole. Opening…',
        handoff: [
            'Alright, enough buzzwords. Closing up and handing control to a real human…',
            '> shutting down buzzword generator…',
            '> booting Sergei Blashkevich — Product Engineer'
        ],
        reveal: 'AI without an engineer is exactly this buzzword clownery. With one, it’s a working tool. Taking you back to the page.'
    }
};
