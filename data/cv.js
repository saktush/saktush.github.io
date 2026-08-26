/* Single source of truth for CV facts. Each text field is bilingual { ru, en }.
   Edit here to update content and both languages at once. */
window.CV = {
    /* Public, clickable side projects shown right after the hero.
       `href` renders an <a>, `action` renders a <button> handled in main.js. */
    projects: [
        {
            span: 12,
            icon: 'fa-gamepad',
            tags: ['Playable', 'Vanilla JS · без бэкенда'],
            title: { ru: 'Симулятор спринта', en: 'Sprint Simulator' },
            desc: {
                ru: 'Играбельная симуляция компромиссов, на которые идёшь, когда доводишь продукт до релиза: десять дней, ограниченные время, фокус и доверие команды. Срезанные углы возвращаются позже — уже как последствия.',
                en: 'A playable simulation of the trade-offs you make while shipping software: ten days and a limited budget of time, focus, and team trust. Shortcuts come back later as consequences.'
            },
            href: 'game.html',
            cta: { ru: 'Играть', en: 'Play' }
        },
        {
            span: 7,
            image: 'assets/ai-news-logo.jpg',
            tags: ['AI Content', 'n8n · LLM · Telegram'],
            title: { ru: 'ИИ Вести', en: 'AI Vesti' },
            desc: {
                ru: 'Главные тренды искусственного интеллекта из альтернативной вселенной. Никакой скучной аналитики — только сочный, абсурдный и почти правдоподобный детокс для ленты. Внутри автономный контур на self-hosted n8n: генерация, оформление и публикация три раза в день по вторникам, четвергам и субботам.',
                en: 'Top artificial-intelligence trends from an alternative universe. No dull analysis — just the juicy, absurd, almost-plausible detox your feed deserves. Behind it: an autonomous self-hosted n8n loop that writes, formats, and publishes three times a day on Tuesdays, Thursdays, and Saturdays.'
            },
            href: 'https://t.me/poc_bot_news',
            external: true,
            cta: { ru: 'Открыть канал', en: 'Open the channel' }
        },
        {
            span: 5,
            icon: 'fa-robot',
            tags: ['Easter Egg', 'Vanilla JS'],
            title: { ru: 'Псевдо-AI-ассистент', en: 'Fake AI assistant' },
            desc: {
                ru: 'Пародия на корпоративного чат-бота: отвечает баззвордами на что угодно и сам же сливает способ это прекратить. Ни сети, ни модели — просто локальный сценарий.',
                en: 'A parody of the corporate chatbot: it answers anything with buzzwords and leaks the way out on its own. No network, no model — just a local script.'
            },
            action: 'assistant',
            cta: { ru: 'Поговорить', en: 'Say hi' }
        }
    ],

    cases: [
        {
            id: 'teamstorm-mcp',
            tags: ['Open Source Contribution', 'MCP · TeamStorm Public API · TypeScript'],
            title: {
                ru: 'Вклад в TeamStorm MCP Server',
                en: 'TeamStorm MCP Server contribution'
            },
            desc: {
                ru: 'Существующему MCP-серверу с открытым исходным кодом для TeamStorm требовались исправления подключения и более широкое покрытие Public API.',
                en: 'An existing open-source MCP server for TeamStorm needed connection fixes and broader Public API coverage.'
            },
            contribution: {
                ru: 'Исправил авторизацию по токену и сетевую конфигурацию в upstream madebyearth/teamstorm-mcp-server (исходный автор — madebyearth), затем расширил публичную версию: Agile и спринты, документы, портфели, атрибуты, тесты и эксплуатационные ограничения.',
                en: 'Contributed an auth/token/network fix to upstream madebyearth/teamstorm-mcp-server (original author: madebyearth), then extended the public version with Agile and sprints, documents, portfolios, attributes, tests, and operational controls.'
            },
            result: {
                ru: 'Публичный репозиторий на TypeScript содержит модульные и интеграционные тесты, типизированное форматирование, ограничения размера ответа и времени выполнения, телеметрию, документацию по развёртыванию и CI. MIT-лицензия и указание upstream-авторства сохранены.',
                en: 'The public TypeScript repository contains unit and integration tests, typed formatting, response-size and deadline controls, telemetry, deployment docs, and CI. The MIT license and upstream credit are preserved.'
            },
            proof: {
                kind: 'public',
                label: { ru: 'Публичный репозиторий', en: 'Public repository' },
                href: 'https://github.com/saktush/teamstorm-mcp-server'
            },
            wide: true
        },
        {
            id: 'chat-analysis',
            tags: ['AI Ops', 'Python · Telegram · Ollama'],
            title: {
                ru: 'AI-анализ рабочих Telegram-чатов',
                en: 'AI analysis for work Telegram chats'
            },
            desc: {
                ru: 'Нужно было собрать из истории рабочих чатов требования, риски и незакрытые темы, не нарушая ограничения Telegram.',
                en: 'The goal was to surface requirements, risks, and unresolved topics from work-chat history while respecting Telegram limits.'
            },
            contribution: {
                ru: 'Спроектировал Python-пайплайн выгрузки, контроля лимитов, расчёта активности и подготовки контекста для локального AI-анализа.',
                en: 'Designed a Python pipeline for export, rate-limit handling, activity summaries, and context preparation for local AI analysis.'
            },
            result: {
                ru: 'Рабочий пайплайн формирует структурированный отчёт с требованиями, рисками и незакрытыми темами из выгрузки чата.',
                en: 'The working pipeline turns a chat export into a structured report of requirements, risks, and unresolved topics.'
            },
            proof: {
                kind: 'private',
                label: {
                    ru: 'Приватный кейс · детали без закрытых данных',
                    en: 'Private case · details without confidential data'
                }
            }
        },
        {
            id: 'knowledge-assistant',
            tags: ['Knowledge', 'FastAPI · LangChain · Elasticsearch'],
            title: {
                ru: 'Ассистент по внутренней документации',
                en: 'Internal documentation assistant'
            },
            desc: {
                ru: 'Команде требовался единый сценарий поиска ответов по разрозненной внутренней документации.',
                en: 'The team needed a single way to retrieve answers from fragmented internal documentation.'
            },
            contribution: {
                ru: 'Собрал RAG-прототип: парсинг, очистку, индексацию базы знаний и интерфейс вопрос-ответ.',
                en: 'Built a RAG prototype covering parsing, cleaning, knowledge-base indexing, and a Q&A interface.'
            },
            result: {
                ru: 'Собран воспроизводимый прототип полного цикла: от загрузки документов до ответа с найденным контекстом.',
                en: 'A reproducible end-to-end prototype takes source documents through ingestion to an answer with retrieved context.'
            },
            proof: {
                kind: 'private',
                label: {
                    ru: 'Приватный кейс · детали без закрытых данных',
                    en: 'Private case · details without confidential data'
                }
            }
        },
        {
            id: 'tracker-export',
            tags: ['Data Export', 'REST API · CSV · JSON'],
            title: {
                ru: 'Экспорт и нормализация данных из трекера',
                en: 'Tracker data export and normalization'
            },
            desc: {
                ru: 'Для аналитики и миграций требовалась согласованная выгрузка связанных сущностей трекера.',
                en: 'Analytics and migrations required a consistent export of related tracker entities.'
            },
            contribution: {
                ru: 'Спроектировал модели и экспортёры для задач, проектов, пользователей, трудозатрат и связей через REST API.',
                en: 'Designed models and exporters for issues, projects, users, time entries, and relations over the REST API.'
            },
            result: {
                ru: 'Слой экспорта формирует нормализованные CSV и JSON для последующей аналитики, отчётности или миграции.',
                en: 'The export layer produces normalized CSV and JSON for downstream analysis, reporting, or migration.'
            },
            proof: {
                kind: 'private',
                label: {
                    ru: 'Приватный кейс · детали без закрытых данных',
                    en: 'Private case · details without confidential data'
                }
            }
        },
        {
            id: 'dsp-remote-control',
            tags: ['Hardware API', 'UDP · DSP · Python'],
            title: {
                ru: 'Инструменты удалённого управления DSP-процессорами',
                en: 'Remote-control tooling for DSP processors'
            },
            desc: {
                ru: 'Для Exelltech DSP ELT404/808/1616(D) требовались воспроизводимые примеры программного управления по протоколу устройства.',
                en: 'Exelltech DSP ELT404/808/1616(D) needed reproducible examples of programmatic control over the device protocol.'
            },
            contribution: {
                ru: 'В публичном репозитории реализовал UDP-подключение, ASCII-команды, модели Channel/Matrix/Processor, методы сцен, матрицы, усиления и управления, а также тесты и API-справочник.',
                en: 'In the public repository, implemented UDP connectivity, the ASCII command set, Channel/Matrix/Processor models, scene, matrix, gain, and control methods, plus tests and API reference.'
            },
            result: {
                ru: 'Публичная база знаний и примеры кода на Python позволяют изучить и проверить управление поддерживаемыми DSP-моделями.',
                en: 'The public Python knowledge base and code samples make control of the supported DSP models inspectable and testable.'
            },
            proof: {
                kind: 'public',
                label: { ru: 'Публичный репозиторий', en: 'Public repository' },
                href: 'https://github.com/saktush/Exelltech_remote_control'
            }
        },
        {
            id: 'telegram-catalog',
            tags: ['Bot Product', 'Telegram · API · DB'],
            title: {
                ru: 'Каталог продуктов внутри Telegram',
                en: 'Product catalog inside Telegram'
            },
            desc: {
                ru: 'Нужен был компактный Telegram-сценарий поиска и просмотра товаров из внешнего API.',
                en: 'The task was to provide a compact Telegram flow for finding and viewing products from an external API.'
            },
            contribution: {
                ru: 'Собрал кнопочную навигацию, поиск, карточки товаров, интеграцию с API и локальный кеш.',
                en: 'Built button-driven navigation, search, product cards, API integration, and a local cache.'
            },
            result: {
                ru: 'Рабочий сценарий в боте проводит пользователя от поискового запроса до карточки товара из внешнего API.',
                en: 'The working bot flow takes a user from a search query to a product card sourced from the external API.'
            },
            proof: {
                kind: 'private',
                label: {
                    ru: 'Приватный кейс · детали без закрытых данных',
                    en: 'Private case · details without confidential data'
                }
            },
            wide: true
        }
    ],

    capabilities: [
        {
            icon: 'fa-magnifying-glass-chart',
            title: { ru: 'Discovery без лишнего', en: 'Discovery without theater' },
            desc: {
                ru: 'Быстро фиксирую контекст, ограничения и критерии результата. Дальше собираю первый рабочий контур.',
                en: 'Questions, success criteria, constraints, process map, and a fast prototype instead of long bureaucracy.'
            }
        },
        {
            icon: 'fa-plug-circle-bolt',
            title: { ru: 'API и интеграции', en: 'APIs and integrations' },
            desc: {
                ru: 'Разбираю протоколы, проверяю поведение, собираю понятные схемы и устойчивые интеграционные потоки.',
                en: 'I read protocols, test behavior, build clear diagrams, and connect products into working flows.'
            }
        },
        {
            icon: 'fa-robot',
            title: { ru: 'AI как рабочий инструмент', en: 'AI as a tool' },
            desc: {
                ru: 'Применяю LLM там, где это ускоряет работу: анализ переписок, поиск знаний, отчеты и помощники.',
                en: 'I use LLMs where they save real effort: chat analysis, knowledge search, reports, and assistants.'
            }
        },
        {
            icon: 'fa-people-arrows',
            title: { ru: 'Стыковка команд', en: 'Translation between people' },
            desc: {
                ru: 'Помогаю продажам, инженерам и пользователям говорить на одном языке, чтобы решения принимались быстрее и точнее.',
                en: 'I can speak with sales, engineers, partners, and users in a way that makes decisions more precise.'
            }
        },
        {
            icon: 'fa-handshake-angle',
            span: 12,
            title: { ru: 'Участие в чужих проектах', en: 'Work inside other people’s projects' },
            desc: {
                ru: 'Подключаюсь к независимым разработкам как инженер и консультант: помогаю выбрать архитектуру, разобрать интеграции, оценить решение и не утонуть в лишней сложности.',
                en: 'I join independent projects as an engineer and advisor: choosing architecture, untangling integrations, evaluating solutions, and keeping complexity in check.'
            }
        }
    ],

    experience: [
        {
            date: { ru: '2025 — сейчас', en: '2025 — now' },
            role: { ru: 'Lead Presales Engineer · TeamStorm', en: 'Lead Presales Engineer · TeamStorm' },
            desc: {
                ru: 'Техническое сопровождение enterprise-продаж и пилотов, бизнес-анализ As-Is / To-Be, архитектура интеграций, скрипты автоматизации, документация и повторяемые практики. Сейчас — внедрение Harness и автоматизация внутренних процессов.',
                en: 'Technical support for enterprise sales and pilots, As-Is / To-Be analysis, integration architecture, automation scripts, documentation, and repeatable practices. Currently rolling out Harness and automating internal processes.'
            }
        },
        {
            date: { ru: '2023 — 2025', en: '2023 — 2025' },
            role: { ru: 'Engineering Group Lead · DIGIS', en: 'Engineering Group Lead · DIGIS' },
            desc: {
                ru: 'Управление инженерной группой, внутренние IT-продукты, тестирование API и протоколов, схемы, регламенты и экспертная оценка решений.',
                en: 'Engineering group coordination, internal IT products, API/protocol testing, diagrams, standards, and expert product evaluation.'
            }
        },
        {
            date: { ru: '2022 — 2023', en: '2022 — 2023' },
            role: { ru: 'Lead Presales Engineer · DIGIS Pro Audio', en: 'Lead Presales Engineer · DIGIS Pro Audio' },
            desc: {
                ru: 'Технические консультации, спецификации, акустические расчёты, концептуальные схемы подключений и поддержка партнёров.',
                en: 'Technical consulting, specifications, acoustic calculations, conceptual connection diagrams, and partner support.'
            }
        },
        {
            date: { ru: '2016 — 2022', en: '2016 — 2022' },
            role: { ru: 'Technical Director · Show Industry', en: 'Technical Director · Show Industry' },
            desc: {
                ru: 'Технические райдеры, звук/свет/видео, синхронизация контента, подрядчики, зарубежные туры и технические переговоры.',
                en: 'Riders, sound/light/video, content synchronization, vendors, international tours, and technical negotiations.'
            }
        }
    ],

    credentials: {
        ru: 'Образование: звукорежиссура кино и телевидения, ГИТР. Курс Python Developer, Skillbox. English B2.',
        en: 'Education: film and TV sound engineering, GITR. Python Developer course, Skillbox. English B2.'
    }
};
