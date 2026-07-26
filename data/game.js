/* Content for the "Sprint Simulator" game. Bilingual { ru, en } like data/cv.js.
   Costs use short keys: t = time, f = focus, r = trust. Every option costs some
   time — a day always costs a day. `debt: true` shuffles a debt card into the
   rest of the deck; the player sees the marker but not the consequence. */

window.GAME = {
    chrome: {
        docTitle: {
            ru: 'Симулятор спринта | Сергей Блашкевич',
            en: 'Sprint Simulator | Sergei Blashkevich'
        },
        home: { ru: 'На главную', en: 'Main page' },
        kicker: { ru: 'Игра', en: 'Game' },
        title: { ru: 'Симулятор спринта', en: 'Sprint Simulator' },
        intro: {
            ru: 'Десять дней, три ресурса и один проект, который нужно довести до продакшена. Каждый день — одна ситуация и один выбор.',
            en: 'Ten days, three resources, and one project that has to reach production. Every day is one situation and one choice.'
        },
        rules: [
            {
                ru: 'Следите за тремя шкалами. Если любая падает до нуля — спринт закончился не так, как вы планировали.',
                en: 'Watch the three meters. If any of them hits zero, the sprint ends in a way you did not plan.'
            },
            {
                ru: 'Дешёвые решения помечены знаком ↯. Они экономят сегодня и возвращаются позже.',
                en: 'Cheap decisions are marked with ↯. They save time today and come back later.'
            },
            {
                ru: 'Иногда советы даёт AI Ассистент 9000. Половина из них — дельные. Половина — нет.',
                en: 'Sometimes AI Assistant 9000 gives advice. Half of it is sound. Half of it is not.'
            }
        ],
        startBtn: { ru: 'Начать спринт', en: 'Start the sprint' },
        projectLabel: { ru: 'Проект спринта', en: 'Sprint project' },
        dayLabel: { ru: 'День', en: 'Day' },
        ofLabel: { ru: 'из', en: 'of' },
        meters: {
            t: { ru: 'Время', en: 'Time' },
            f: { ru: 'Фокус', en: 'Focus' },
            r: { ru: 'Доверие', en: 'Trust' }
        },
        nextBtn: { ru: 'Следующий день', en: 'Next day' },
        resultBtn: { ru: 'Посмотреть итог', en: 'See the result' },
        shipNowBtn: { ru: 'Зарелизить как есть', en: 'Ship it as is' },
        shipNowHint: {
            ru: 'Можно закончить в любой момент — но верхний ранг так не получить.',
            en: 'You can finish at any point — but the top rank is out of reach that way.'
        },
        debtBadge: { ru: 'быстрое решение', en: 'quick fix' },
        aiTag: { ru: 'AI Ассистент 9000 советует', en: 'AI Assistant 9000 advises' },
        accept: { ru: 'Принять совет', en: 'Take the advice' },
        reject: { ru: 'Отклонить', en: 'Ignore it' },
        bestLabel: { ru: 'Лучший результат', en: 'Best result' },
        againBtn: { ru: 'Ещё раз', en: 'Play again' },
        rankLabel: { ru: 'Ранг', en: 'Rank' },
        realLead: {
            ru: 'Кстати, этот проект настоящий — он из моих кейсов:',
            en: 'By the way, that project is real — it is one of my cases:'
        },
        toWork: { ru: 'Смотреть кейсы', en: 'See the cases' },
        toContact: { ru: 'Написать мне', en: 'Get in touch' },
        fallbackProject: {
            ru: 'Внутренний инструмент для команды',
            en: 'An internal tool for the team'
        }
    },

    /* Day 1, day 9 and day 10 are always these. Days 2-8 are drawn from the deck. */
    scripted: {
        kickoff: {
            id: 'kickoff',
            title: { ru: 'Первый день', en: 'Day one' },
            text: {
                ru: 'Задача сформулирована одной строкой в чате: «нужно к концу спринта». Команда смотрит на вас и ждёт, с чего начинать.',
                en: 'The task arrived as one line in a chat: "we need it by the end of the sprint." The team is looking at you, waiting for a starting point.'
            },
            options: [
                {
                    label: { ru: 'День на вопросы и критерии результата', en: 'Spend the day on questions and success criteria' },
                    c: { t: -12, f: 8, r: 4 },
                    result: {
                        ru: 'Выясняется, что половина «обязательного» никому не нужна. Команда точно знает, что делает.',
                        en: 'Half of the "must-haves" turn out to be nobody\'s. The team knows exactly what it is building.'
                    }
                },
                {
                    label: { ru: 'Сразу писать код, разберёмся по ходу', en: 'Start coding, figure it out on the way' },
                    c: { t: -5, f: -5, r: 6 },
                    debt: true,
                    result: {
                        ru: 'Первый коммит через час — все довольны. Что именно вы делаете, пока не обсуждали.',
                        en: 'First commit within the hour, everyone is pleased. What exactly you are building has not come up yet.'
                    }
                },
                {
                    label: { ru: 'Попросить AI-ассистента составить план', en: 'Ask the AI assistant to draft a plan' },
                    c: { t: -8, f: -6, r: 8 },
                    result: {
                        ru: 'Получен красивый роадмап с фазами «синергия» и «трансформация». Заказчик в восторге, команда — нет.',
                        en: 'A beautiful roadmap arrives with phases named "synergy" and "transformation." The stakeholder loves it, the team does not.'
                    }
                }
            ]
        },

        scope: {
            id: 'scope',
            title: { ru: 'Ещё одна маленькая фича', en: 'One more small feature' },
            text: {
                ru: 'За день до релиза приходит заказчик: «совсем небольшая доработка, но без неё показывать нельзя». Она действительно небольшая. И действительно нужная.',
                en: 'A day before release the stakeholder shows up: "a tiny addition, but we cannot demo without it." It genuinely is small. And it genuinely matters.'
            },
            options: [
                {
                    label: { ru: 'Взять — и успеть', en: 'Take it — and make it' },
                    c: { t: -22, f: -8, r: 16 },
                    scope: true,
                    result: {
                        ru: 'Дорого, но фича на месте и работает. Это тот случай, когда «ещё немного» действительно стоило того.',
                        en: 'Expensive, but the feature is in and it works. This is the rare case where "just a bit more" was actually worth it.'
                    }
                },
                {
                    label: { ru: 'Отказать и зафиксировать в следующий спринт', en: 'Say no, book it for the next sprint' },
                    c: { t: -5, f: 6, r: -17 },
                    result: {
                        ru: 'Релиз в безопасности, заказчик слегка разочарован. Профессионально — но без подвига.',
                        en: 'The release is safe and the stakeholder is mildly disappointed. Professional — but no heroics.'
                    }
                }
            ]
        },

        ship: {
            id: 'ship',
            title: { ru: 'День релиза', en: 'Release day' },
            text: {
                ru: 'Всё собрано. Остался последний день и последний выбор: как именно вы это отдаёте людям.',
                en: 'Everything is assembled. One day left and one last choice: how exactly you hand this to people.'
            },
            options: [
                {
                    label: { ru: 'Прогнать по чек-листу и отдать с инструкцией', en: 'Run the checklist, ship it with a short guide' },
                    c: { t: -8, f: -4, r: 12 },
                    result: {
                        ru: 'Инструмент попал к людям вместе с понятным описанием. Им начали пользоваться в тот же день.',
                        en: 'The tool reached people together with a clear description. They started using it the same day.'
                    }
                },
                {
                    label: { ru: 'Просто выкатить — разберутся', en: 'Just push it — they will figure it out' },
                    c: { t: -3, f: 4, r: -15 },
                    result: {
                        ru: 'Релиз состоялся. Первые вопросы «а как этим пользоваться» пришли через двадцать минут.',
                        en: 'The release happened. The first "so how do I use this" arrived twenty minutes later.'
                    }
                }
            ]
        }
    },

    /* Situation deck for days 2-8. */
    cards: [
        {
            id: 'demo',
            title: { ru: 'Демо в пятницу', en: 'Demo on Friday' },
            text: {
                ru: 'Руководитель увидел у конкурента красивый продукт и пообещал показать «наш такой же» в пятницу. Сегодня среда.',
                en: 'An executive saw a competitor\'s polished product and promised to show "ours, but the same" on Friday. Today is Wednesday.'
            },
            options: [
                {
                    label: { ru: 'Собрать честное демо того, что уже работает', en: 'Build an honest demo of what already works' },
                    c: { t: -10, f: -4, r: 10 },
                    result: {
                        ru: 'Показали меньше обещанного, но всё показанное работало вживую. Вопросов не осталось.',
                        en: 'You showed less than promised, but everything shown worked live. No questions left.'
                    }
                },
                {
                    label: { ru: 'Сделать красивый прототип на скриншотах', en: 'Fake a pretty prototype with screenshots' },
                    c: { t: -8, f: -6, r: 14 },
                    debt: true,
                    result: {
                        ru: 'Аплодисменты. Теперь все ждут именно это — и именно на следующей неделе.',
                        en: 'Applause. Now everyone expects exactly that — and expects it next week.'
                    }
                },
                {
                    label: { ru: 'Перенести демо и объяснить почему', en: 'Move the demo and explain why' },
                    c: { t: -4, f: 8, r: -15 },
                    result: {
                        ru: 'Неприятный разговор на десять минут. Зато неделя осталась рабочей.',
                        en: 'Ten unpleasant minutes of conversation. In exchange, the week stays a working week.'
                    }
                }
            ]
        },
        {
            id: 'outage',
            title: { ru: 'Прод лежит', en: 'Production is down' },
            text: {
                ru: 'Соседний сервис перестал отвечать, и пользователи видят ошибку. Ваш спринт тут ни при чём, но чинить будете вы.',
                en: 'A neighbouring service stopped responding and users are seeing an error. Your sprint has nothing to do with it, but you are the one fixing it.'
            },
            options: [
                {
                    label: { ru: 'Найти причину и починить как следует', en: 'Find the root cause and fix it properly' },
                    c: { t: -16, f: -6, r: 12 },
                    result: {
                        ru: 'Полдня потеряно, но причина найдена и закрыта. Второй раз это не повторится.',
                        en: 'Half a day gone, but the cause is found and closed. It will not happen twice.'
                    }
                },
                {
                    label: { ru: 'Перезапустить и вернуться к работе', en: 'Restart it and get back to work' },
                    c: { t: -5, f: -3, r: 4 },
                    debt: true,
                    result: {
                        ru: 'Поднялось за минуту. Почему упало — так и не выяснили.',
                        en: 'Back up in a minute. Why it fell over is still an open question.'
                    }
                }
            ]
        },
        {
            id: 'meeting',
            title: { ru: 'Совещание о совещаниях', en: 'A meeting about meetings' },
            text: {
                ru: 'В календаре появился двухчасовой синк по улучшению процесса синков. Приглашены все, повестки нет.',
                en: 'A two-hour sync about improving syncs appeared in the calendar. Everyone is invited, there is no agenda.'
            },
            options: [
                {
                    label: { ru: 'Сходить и поучаствовать', en: 'Go and take part' },
                    c: { t: -12, f: -10, r: 8 },
                    result: {
                        ru: 'Два часа. Решили собраться ещё раз, когда будет больше данных.',
                        en: 'Two hours. The decision was to meet again once there is more data.'
                    }
                },
                {
                    label: { ru: 'Прислать письменный статус вместо себя', en: 'Send a written status instead of yourself' },
                    c: { t: -5, f: 4, r: -7 },
                    result: {
                        ru: 'Статус прочитали двое. Зато день остался целым.',
                        en: 'Two people read the status. In exchange, the day stayed intact.'
                    }
                },
                {
                    label: { ru: 'Молча не прийти', en: 'Quietly not show up' },
                    c: { t: -3, f: 10, r: -20 },
                    result: {
                        ru: 'Продуктивнейший день спринта. И один вопрос в личке вечером.',
                        en: 'The most productive day of the sprint. And one direct message in the evening.'
                    }
                }
            ]
        },
        {
            id: 'legacy',
            title: { ru: 'Недокументированный API', en: 'An undocumented API' },
            text: {
                ru: 'Интеграция нужна с системой, у которой нет документации, зато есть автор, уволившийся два года назад.',
                en: 'You need to integrate with a system that has no documentation but does have an author who left two years ago.'
            },
            options: [
                {
                    label: { ru: 'Разобрать протокол и записать схему', en: 'Read the protocol and write down the schema' },
                    c: { t: -14, f: 6, r: 6 },
                    result: {
                        ru: 'День на реверс — и появилась схема, по которой теперь работает вся команда.',
                        en: 'A day of reverse-engineering produced a diagram the whole team now works from.'
                    }
                },
                {
                    label: { ru: 'Скопировать рабочий кусок из соседнего проекта', en: 'Copy a working chunk from a neighbouring project' },
                    c: { t: -4, f: -4, r: 4 },
                    debt: true,
                    result: {
                        ru: 'Заработало сразу. Что именно там происходит — вопрос открытый.',
                        en: 'It worked immediately. What exactly happens in there remains open.'
                    }
                },
                {
                    label: { ru: 'Написать вендору и ждать ответ', en: 'Email the vendor and wait' },
                    c: { t: -9, f: -2, r: -10 },
                    result: {
                        ru: 'Ответ пришёл на третий день и оказался ссылкой на ту же страницу, что вы уже читали.',
                        en: 'The answer arrived on the third day and was a link to the page you had already read.'
                    }
                }
            ]
        },
        {
            id: 'intern',
            title: { ru: 'В команду вышел стажёр', en: 'An intern joined the team' },
            text: {
                ru: 'Способный, мотивированный и совершенно не в контексте. Спринт при этом никто не сдвигал.',
                en: 'Capable, motivated, and entirely without context. Nobody moved the sprint deadline for this.'
            },
            options: [
                {
                    label: { ru: 'Потратить день на нормальный онбординг', en: 'Spend a day on real onboarding' },
                    c: { t: -11, f: 12, r: 2 },
                    result: {
                        ru: 'День потерян, но со вторника он закрывает задачи сам и не дёргает команду.',
                        en: 'A day lost, but from Tuesday on they close tickets alone and stop interrupting the team.'
                    }
                },
                {
                    label: { ru: 'Выдать задачи и посмотреть, что получится', en: 'Hand over tickets and see what happens' },
                    c: { t: -3, f: -8, r: 2 },
                    debt: true,
                    result: {
                        ru: 'Задачи взяты в работу. Ревью обещает быть интересным.',
                        en: 'The tickets are in progress. The review promises to be interesting.'
                    }
                }
            ]
        },
        {
            id: 'export',
            title: { ru: 'Аналитике срочно нужна выгрузка', en: 'Analytics urgently needs an export' },
            text: {
                ru: 'Просят «просто выгрузить данные в таблицу». Это третий такой запрос за месяц, и каждый раз формат новый.',
                en: 'They ask you to "just dump the data into a spreadsheet." This is the third such request this month, and the format is new every time.'
            },
            options: [
                {
                    label: { ru: 'Сделать выгрузку руками за полчаса', en: 'Export it by hand in half an hour' },
                    c: { t: -6, f: -3, r: 8 },
                    result: {
                        ru: 'Аналитика довольна. Через неделю попросят снова.',
                        en: 'Analytics is happy. They will ask again next week.'
                    }
                },
                {
                    label: { ru: 'Написать экспортер, который закроет и следующие разы', en: 'Write an exporter that covers the next times too' },
                    c: { t: -13, f: 8, r: 4 },
                    result: {
                        ru: 'Дороже сегодня, бесплатно всегда потом. Аналитика ходит сама.',
                        en: 'More expensive today, free from now on. Analytics serves itself.'
                    }
                }
            ]
        },
        {
            id: 'privacy',
            title: { ru: 'Вопрос от юриста', en: 'A question from legal' },
            text: {
                ru: 'В инструменте видны персональные данные сотрудников. Юрист спрашивает, кто и зачем имеет к ним доступ.',
                en: 'The tool exposes employees\' personal data. Legal is asking who has access to it and why.'
            },
            options: [
                {
                    label: { ru: 'Разобраться с доступами сейчас', en: 'Sort out access rights now' },
                    c: { t: -10, f: -4, r: 12 },
                    result: {
                        ru: 'Полдня на роли и маскирование полей. Вопрос закрыт до того, как стал проблемой.',
                        en: 'Half a day on roles and field masking. The question closed before it became a problem.'
                    }
                },
                {
                    label: { ru: 'Ответить, что это внутренний инструмент', en: 'Reply that it is an internal tool' },
                    c: { t: -3, f: 2, r: -9 },
                    debt: true,
                    result: {
                        ru: 'Формально верно. Юрист сохранил переписку.',
                        en: 'Formally correct. Legal saved the thread.'
                    }
                }
            ]
        },
        {
            id: 'refactor',
            title: { ru: 'Просьба на рефакторинг', en: 'A refactoring request' },
            text: {
                ru: 'Коллега предлагает переписать модуль, который «невозможно поддерживать». Модуль работает и не менялся полгода.',
                en: 'A colleague proposes rewriting a module that is "impossible to maintain." The module works and has not changed in six months.'
            },
            options: [
                {
                    label: { ru: 'Отложить до конца спринта', en: 'Postpone it until after the sprint' },
                    c: { t: -4, f: 4, r: -7 },
                    result: {
                        ru: 'Записали в бэклог. Мир не рухнул.',
                        en: 'Logged in the backlog. The world did not end.'
                    }
                },
                {
                    label: { ru: 'Согласиться — коллега же лучше знает', en: 'Agree — they know the code better' },
                    c: { t: -15, f: -6, r: 4 },
                    result: {
                        ru: 'Переписали. Стало красивее и на два новых бага богаче.',
                        en: 'Rewritten. Prettier now, and two new bugs richer.'
                    }
                },
                {
                    label: { ru: 'Спросить, какую конкретную боль это снимет', en: 'Ask which concrete pain it removes' },
                    c: { t: -5, f: 8, r: 2 },
                    result: {
                        ru: 'Выяснилось, что мешает одна функция из тридцати. Её и починили за час.',
                        en: 'It turned out one function out of thirty was the problem. Fixed in an hour.'
                    }
                }
            ]
        },
        {
            id: 'metric',
            title: { ru: 'Метрика рухнула', en: 'A metric collapsed' },
            text: {
                ru: 'На дашборде показатель упал вдвое за ночь. В чате уже обсуждают, что делать.',
                en: 'A number on the dashboard halved overnight. The chat is already discussing what to do about it.'
            },
            options: [
                {
                    label: { ru: 'Сначала проверить, верны ли сами данные', en: 'First check whether the data itself is correct' },
                    c: { t: -6, f: 6, r: 8 },
                    result: {
                        ru: 'Сломался не продукт, а джоба сбора. Полчаса — и паника отменена.',
                        en: 'It was the collection job, not the product. Half an hour, and the panic is cancelled.'
                    }
                },
                {
                    label: { ru: 'Срочно принять меры по восстановлению', en: 'Take urgent recovery measures' },
                    c: { t: -14, f: -10, r: 2 },
                    result: {
                        ru: 'Полдня оптимизаций, потом выяснилось, что данные были кривые. Оптимизации, впрочем, не помешали.',
                        en: 'Half a day of optimizations, then the data turned out to be broken. The optimizations did not hurt, though.'
                    }
                }
            ]
        },
        {
            id: 'competitor',
            title: { ru: '«Сделайте как у них»', en: '"Make it like theirs"' },
            text: {
                ru: 'Прислали ссылку на чужой продукт с комментарием «вот так и надо». Функций там втрое больше, а задача — другая.',
                en: 'Someone sent a link to another product with the comment "this is how it should be." It has three times the features and solves a different problem.'
            },
            options: [
                {
                    label: { ru: 'Разобрать, какая одна функция им реально нужна', en: 'Work out which single feature they actually need' },
                    c: { t: -8, f: 6, r: 6 },
                    result: {
                        ru: 'Нужна была одна кнопка. Её и сделали, за час.',
                        en: 'They needed one button. You built it, in an hour.'
                    }
                },
                {
                    label: { ru: 'Скопировать интерфейс целиком', en: 'Copy the whole interface' },
                    c: { t: -12, f: -8, r: 10 },
                    debt: true,
                    result: {
                        ru: 'Выглядит солидно. Половина элементов ни к чему не подключена.',
                        en: 'Looks impressive. Half the elements are not wired to anything.'
                    }
                }
            ]
        },
        {
            id: 'nightrelease',
            title: { ru: 'Релиз ночью', en: 'A release at night' },
            text: {
                ru: 'Есть готовый кусок, который можно выкатить сегодня ночью — пользователей нет, риска меньше. Команда уже двенадцать часов на ногах.',
                en: 'There is a finished chunk you could push tonight — no users online, less risk. The team has been up for twelve hours.'
            },
            options: [
                {
                    label: { ru: 'Выкатывать сейчас, пока всё в голове', en: 'Push it now, while it is all still in your head' },
                    c: { t: 4, f: -14, r: 6 },
                    result: {
                        ru: 'Выкатили в час ночи. Работает. Следующий день команда почти не работает.',
                        en: 'Pushed at 1 a.m. It works. The next day the team barely functions.'
                    }
                },
                {
                    label: { ru: 'Разойтись и выкатить утром', en: 'Go home and push in the morning' },
                    c: { t: -7, f: 10, r: -6 },
                    result: {
                        ru: 'Утром нашли опечатку в конфиге, которую ночью бы точно пропустили.',
                        en: 'In the morning you found a typo in the config that would certainly have slipped through at night.'
                    }
                }
            ]
        },
        {
            id: 'user',
            title: { ru: 'Живой пользователь', en: 'An actual user' },
            text: {
                ru: 'Человек, для которого всё это строится, готов уделить вам сорок минут. Прямо сейчас, но только сейчас.',
                en: 'The person this is all being built for can give you forty minutes. Right now, and only now.'
            },
            options: [
                {
                    label: { ru: 'Бросить всё и поговорить', en: 'Drop everything and talk' },
                    c: { t: -7, f: 10, r: 8 },
                    result: {
                        ru: 'За сорок минут выяснилось, что две запланированные фичи не нужны, а одна незапланированная — критична.',
                        en: 'In forty minutes you learned that two planned features are unnecessary and one unplanned one is critical.'
                    }
                },
                {
                    label: { ru: 'Дописать текущую задачу, поговорить потом', en: 'Finish the current task, talk later' },
                    c: { t: -4, f: -4, r: -13 },
                    result: {
                        ru: 'Задача дописана. «Потом» в этом спринте так и не наступило.',
                        en: 'The task got finished. "Later" never arrived in this sprint.'
                    }
                }
            ]
        }
    ],

    /* Inserted into the remaining deck when a `debt: true` option is taken. */
    debt: [
        {
            id: 'debt-hotfix',
            title: { ru: 'Возвращается', en: 'It came back' },
            text: {
                ru: 'То быстрое решение, которое вы приняли пару дней назад, сломалось — и утащило за собой соседний кусок.',
                en: 'That quick fix you took a couple of days ago broke — and took a neighbouring piece with it.'
            },
            options: [
                {
                    label: { ru: 'Разобрать и переделать нормально', en: 'Unpick it and redo it properly' },
                    c: { t: -16, f: -6, r: 4 },
                    result: {
                        ru: 'Дорого. Зато больше не всплывёт.',
                        en: 'Expensive. But it will not surface again.'
                    }
                },
                {
                    label: { ru: 'Подпереть ещё раз', en: 'Prop it up one more time' },
                    c: { t: -8, f: -10, r: -10 },
                    result: {
                        ru: 'Держится. Команда старается не смотреть в ту сторону.',
                        en: 'It holds. The team is trying not to look in that direction.'
                    }
                }
            ]
        },
        {
            id: 'debt-load',
            title: { ru: 'Не держит нагрузку', en: 'It does not hold under load' },
            text: {
                ru: 'На реальных объёмах то, что работало на демо-данных, начинает отваливаться по таймауту.',
                en: 'At real volumes, the thing that worked on demo data starts timing out.'
            },
            options: [
                {
                    label: { ru: 'Переписать проблемное место', en: 'Rewrite the problem area' },
                    c: { t: -14, f: -4, r: 6 },
                    result: {
                        ru: 'Полтора дня — и оно держит. Больше к этому не возвращаемся.',
                        en: 'A day and a half, and it holds. You never come back to this.'
                    }
                },
                {
                    label: { ru: 'Поднять таймауты и ограничить объём', en: 'Raise the timeouts and cap the volume' },
                    c: { t: -6, f: -8, r: -12 },
                    result: {
                        ru: 'Формально работает. На больших выгрузках лучше не пробовать.',
                        en: 'Formally it works. Best not to try it on large exports.'
                    }
                }
            ]
        },
        {
            id: 'debt-nobody',
            title: { ru: 'Никто не знает, как это работает', en: 'Nobody knows how it works' },
            text: {
                ru: 'Нужно поменять поведение в куске, который когда-то просто заработал. Автор изменений — вы, но объяснить не можете.',
                en: 'You need to change the behaviour of a chunk that once simply started working. You wrote it, and you cannot explain it.'
            },
            options: [
                {
                    label: { ru: 'Сесть и разобраться, записать схему', en: 'Sit down, work it out, write the schema' },
                    c: { t: -12, f: 4, r: 2 },
                    result: {
                        ru: 'Оказалось проще, чем выглядело. Теперь это знает вся команда.',
                        en: 'Simpler than it looked. Now the whole team knows it.'
                    }
                },
                {
                    label: { ru: 'Обойти сбоку, не трогая', en: 'Route around it without touching it' },
                    c: { t: -7, f: -8, r: -2 },
                    result: {
                        ru: 'Обошли. Теперь там два способа сделать одно и то же.',
                        en: 'Routed around. Now there are two ways to do the same thing.'
                    }
                }
            ]
        },
        {
            id: 'debt-ai',
            title: { ru: 'Ассистент навёл порядок', en: 'The assistant tidied up' },
            text: {
                ru: 'AI Ассистент 9000 проактивно оптимизировал конфиг, который вы разрешили ему трогать. Половина переменных переименована «для консистентности».',
                en: 'AI Assistant 9000 proactively optimized the config you let it touch. Half the variables are renamed "for consistency."'
            },
            options: [
                {
                    label: { ru: 'Откатить и проверить всё руками', en: 'Roll it back and check everything by hand' },
                    c: { t: -11, f: -2, r: 2 },
                    result: {
                        ru: 'Откат прошёл чисто. Доступ к конфигу у ассистента отозван.',
                        en: 'The rollback was clean. The assistant\'s config access has been revoked.'
                    }
                },
                {
                    label: { ru: 'Оставить — выглядит же аккуратнее', en: 'Keep it — it does look tidier' },
                    c: { t: -5, f: -12, r: -2 },
                    result: {
                        ru: 'Выглядит аккуратнее. Работает через раз.',
                        en: 'It does look tidier. It works about half the time.'
                    }
                }
            ]
        }
    ],

    /* Bullshit Detector rounds. `real: true` means the advice is genuinely sound
       under the corporate wording; `real: false` means it sounds reasonable and
       is not. Two of each kind are deliberately hard to call. */
    detector: [
        {
            id: 'det-dashboard',
            real: true,
            statement: {
                ru: 'Прежде чем строить дашборд, зафиксируйте, какое решение по нему будут принимать.',
                en: 'Before building the dashboard, pin down which decision it will be used to make.'
            },
            good: { t: -5, f: 8, r: 4 },
            bad: { t: -12, f: -6, r: -2 },
            whyRight: {
                ru: 'Совет дельный: дашборд без решения за ним — это красивая картинка, которую никто не открывает.',
                en: 'Sound advice: a dashboard with no decision behind it is a pretty picture nobody opens.'
            },
            whyWrong: {
                ru: 'А совет был дельный. Дашборд собрали, повесили — и за спринт его открыли дважды.',
                en: 'That advice was actually sound. The dashboard got built, shipped, and opened twice all sprint.'
            }
        },
        {
            id: 'det-parallel',
            real: false,
            statement: {
                ru: 'Чтобы успеть к сроку, возьмите все задачи в работу параллельно — так спринт закроется быстрее.',
                en: 'To hit the deadline, start all the tasks in parallel — that way the sprint closes faster.'
            },
            good: { t: -5, f: 6, r: 2 },
            bad: { t: -14, f: -10, r: -2 },
            whyRight: {
                ru: 'Правильно отклонили: параллельно начатое всё равно заканчивается последовательно, только позже.',
                en: 'Right call: things started in parallel still finish sequentially, only later.'
            },
            whyWrong: {
                ru: 'Взяли всё сразу. К пятнице в работе восемь задач и закрыта ни одна.',
                en: 'You started everything. By Friday eight tasks are in progress and none are done.'
            }
        },
        {
            id: 'det-repro',
            real: true,
            statement: {
                ru: 'Час на стабильное воспроизведение бага экономит день на его починку.',
                en: 'An hour spent reproducing a bug reliably saves a day of fixing it.'
            },
            good: { t: -4, f: 8, r: 4 },
            bad: { t: -13, f: -6, r: 0 },
            whyRight: {
                ru: 'Так и есть. Починили с первого раза, потому что точно знали, что чините.',
                en: 'Exactly right. Fixed on the first attempt, because you knew precisely what you were fixing.'
            },
            whyWrong: {
                ru: 'Чинили наугад. Три попытки, полтора дня, баг всё ещё иногда воспроизводится.',
                en: 'You fixed it blind. Three attempts, a day and a half, and it still reproduces sometimes.'
            }
        },
        {
            id: 'det-synergy',
            real: false,
            statement: {
                ru: 'Предлагаю проактивно синергировать кросс-функциональные ценности через AI-first-майндсет.',
                en: 'I suggest we proactively synergize cross-functional values through an AI-first mindset.'
            },
            good: { t: -3, f: 8, r: 2 },
            bad: { t: -14, f: -12, r: 4 },
            whyRight: {
                ru: 'Ни одного существительного, за которое можно взяться руками. Отклонено верно.',
                en: 'Not a single noun you can put your hands on. Correctly rejected.'
            },
            whyWrong: {
                ru: 'Провели воркшоп по синергии. Четыре часа, флипчарт, ноль изменений в продукте.',
                en: 'You ran a synergy workshop. Four hours, a flipchart, zero changes to the product.'
            }
        },
        {
            id: 'det-contract',
            real: true,
            statement: {
                ru: 'Если интеграция падает раз в неделю — чините контракт данных, а не добавляйте ретраи.',
                en: 'If the integration fails once a week, fix the data contract instead of adding retries.'
            },
            good: { t: -6, f: 8, r: 6 },
            bad: { t: -11, f: -6, r: -4 },
            whyRight: {
                ru: 'Верно. Ретраи прячут проблему, контракт её убирает.',
                en: 'Correct. Retries hide the problem; the contract removes it.'
            },
            whyWrong: {
                ru: 'Добавили ретраи. Теперь падает раз в неделю, но тихо и три раза подряд.',
                en: 'You added retries. Now it fails once a week — quietly, and three times in a row.'
            }
        },
        {
            id: 'det-docs',
            real: false,
            statement: {
                ru: 'Задокументируйте всё до последней детали прямо сейчас — потом времени не будет.',
                en: 'Document everything down to the last detail right now — there will be no time later.'
            },
            good: { t: -4, f: 6, r: 2 },
            bad: { t: -15, f: -8, r: 2 },
            whyRight: {
                ru: 'Посреди спринта документировать нужно решения и схемы, а не каждую строчку. Отклонено верно.',
                en: 'Mid-sprint you document decisions and diagrams, not every line. Correctly rejected.'
            },
            whyWrong: {
                ru: 'Полтора дня на документацию кода, который к пятнице переписали наполовину.',
                en: 'A day and a half documenting code that was half rewritten by Friday.'
            }
        }
    ],

    endings: {
        win: [
            {
                id: 'firefighter',
                rank: { ru: 'Пожарный', en: 'Firefighter' },
                title: { ru: 'Зарелизили. С боем.', en: 'Shipped. The hard way.' },
                text: {
                    ru: 'Проект в продакшене — и это главное. Правда, весь спринт вы тушили, а не строили, и команда это чувствует. Работает, но повторять так каждый раз не выйдет.',
                    en: 'The project is in production, and that is what counts. Although you spent the sprint putting out fires rather than building, and the team can feel it. It works, but this is not repeatable.'
                }
            },
            {
                id: 'operator',
                rank: { ru: 'Оператор', en: 'Operator' },
                title: { ru: 'Спокойный, аккуратный релиз.', en: 'A calm, careful release.' },
                text: {
                    ru: 'Всё обещанное на месте, сроки соблюдены, никто не выгорел. Ровно та работа, которую ждут от хорошего инженера. Пространство для подвига вы, впрочем, обошли стороной.',
                    en: 'Everything promised is there, the deadline held, nobody burned out. Exactly the work expected from a good engineer. You did, however, walk past the room for something more.'
                }
            },
            {
                id: 'engineer',
                rank: { ru: 'Продуктовый инженер', en: 'Product Engineer' },
                title: { ru: 'Не просто сдали — сделали лучше, чем просили.', en: 'Not just delivered — better than asked.' },
                text: {
                    ru: 'Вы взяли дополнительный объём в последний день и всё равно успели, потому что к этому моменту у вас были и время, и доверие, и живая команда. Это и есть разница между «закрыл задачи» и «сделал продукт».',
                    en: 'You took extra scope on the last day and still made it, because by then you had time, trust, and a team that was still standing. That is the difference between closing tickets and building a product.'
                }
            }
        ],
        loss: {
            t: {
                title: { ru: 'Время кончилось', en: 'Time ran out' },
                text: {
                    ru: 'Дедлайн наступил раньше, чем релиз. Задачи были нужные, каждая по отдельности оправданная — просто их оказалось на два спринта. Обычно это лечится не скоростью, а разговором на первом дне.',
                    en: 'The deadline arrived before the release. The tasks were all necessary and each one justified — there were simply two sprints of them. The cure is usually not speed, but a conversation on day one.'
                }
            },
            f: {
                title: { ru: 'Команда выгорела', en: 'The team burned out' },
                text: {
                    ru: 'Формально всё ещё можно успеть. Фактически работать уже некому. Фокус — единственный ресурс, который нельзя занять у следующего спринта.',
                    en: 'Formally there is still time. In practice there is nobody left to work. Focus is the one resource you cannot borrow from the next sprint.'
                }
            },
            r: {
                title: { ru: 'Проект закрыли', en: 'The project was cancelled' },
                text: {
                    ru: 'Код был в порядке. Просто к этому моменту никто уже не верил, что он появится. Доверие тратится незаметно и восстанавливается медленнее, чем пишется любой модуль.',
                    en: 'The code was fine. By that point nobody believed it would ever arrive. Trust drains quietly and comes back slower than any module gets written.'
                }
            }
        }
    }
};
