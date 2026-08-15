/* Content for the "Sprint Simulator" game. Bilingual { ru, en } like data/cv.js.
   Costs use short keys: t = time, f = focus, r = trust. Every option costs some
   time — a day always costs a day. `debt: true` shuffles a debt card into the
   rest of the deck; the player sees the marker but not the consequence.

   Cards carry an optional `ai` block: what the assistant advises, which option it
   endorses, and whether that advice is actually sound. Statements may contain
   {{glossary-id}} tokens, rendered as clickable terms. Half the point of the
   glossary is that a straight definition of a buzzword exposes it. */

window.GAME = {
    /* Terms the player can tap. Real engineering jargon gets a plain definition;
       buzzwords get an equally straight one, which is what gives them away. Both
       are clickable, so the presence of a link never leaks the answer. */
    glossary: {
        'agile': {
            term: { ru: 'agile', en: 'agile' },
            def: {
                ru: 'Набор принципов о коротком цикле обратной связи. Про быструю проверку решений, а не про их отсутствие.',
                en: 'A set of principles about short feedback loops. About testing decisions quickly, not about having none.'
            }
        },
        'scope-freeze': {
            term: { ru: 'заморозка скоупа', en: 'scope freeze' },
            def: {
                ru: 'Запрет на новые требования ближе к релизу. Работает, когда запас времени исчерпан. До этого — просто отказ от пользы.',
                en: 'A ban on new requirements close to release. It works once the time buffer is gone. Before that it is just refusing value.'
            }
        },
        'prototype': {
            term: { ru: 'прототип', en: 'prototype' },
            def: {
                ru: 'Демонстрационная версия без работающей начинки. Показывает замысел и ничего не доказывает о готовности.',
                en: 'A demo version with nothing working behind it. It shows intent and proves nothing about readiness.'
            }
        },
        'retry': {
            term: { ru: 'ретраи', en: 'retries' },
            def: {
                ru: 'Повтор неудавшегося запроса. Лечит случайные сбои и маскирует системные.',
                en: 'Repeating a failed request. Cures random failures and masks systematic ones.'
            }
        },
        'data-contract': {
            term: { ru: 'контракт данных', en: 'data contract' },
            def: {
                ru: 'Договорённость о том, в каком виде одна система передаёт данные другой. Пока её нет, ломаться будет регулярно.',
                en: 'An agreement on the shape in which one system hands data to another. Until it exists, things break on a schedule.'
            }
        },
        'yagni': {
            term: { ru: 'YAGNI', en: 'YAGNI' },
            def: {
                ru: 'You Aren\'t Gonna Need It: не строить то, что понадобится «когда-нибудь». К третьему одинаковому запросу «когда-нибудь» уже наступило.',
                en: 'You Aren\'t Gonna Need It: do not build for "someday." By the third identical request, someday has arrived.'
            }
        },
        'personal-data': {
            term: { ru: 'персональные данные', en: 'personal data' },
            def: {
                ru: 'Сведения, по которым можно опознать человека. Регулируются законом, а не приоритетами спринта.',
                en: 'Information that identifies a person. Governed by law, not by sprint priorities.'
            }
        },
        'data-driven': {
            term: { ru: 'data-driven', en: 'data-driven' },
            def: {
                ru: 'Решения на основе данных. Ничего не говорит о том, проверены ли сами данные.',
                en: 'Decisions based on data. Says nothing about whether the data itself was checked.'
            }
        },
        'cross-functional': {
            term: { ru: 'кросс-функциональные', en: 'cross-functional' },
            def: {
                ru: 'Из специалистов разного профиля. В предложении без глагола означает «люди».',
                en: 'Made up of different specialisms. In a sentence with no verb, it means "people."'
            }
        },
        'ai-first': {
            term: { ru: 'AI-first', en: 'AI-first' },
            def: {
                ru: 'Обозначение продукта, где ИИ заявлен раньше задачи. Проверяемого содержания не имеет.',
                en: 'A label for a product where the AI is announced before the problem. Has no checkable content.'
            }
        },
        'synergy': {
            term: { ru: 'синергировать', en: 'synergize' },
            def: {
                ru: 'Общепринятого определения не имеет. В инженерном разговоре обычно занимает место отсутствующего аргумента.',
                en: 'Has no agreed definition. In an engineering conversation it usually occupies the space where an argument would go.'
            }
        },
        'tech-debt': {
            term: { ru: 'техдолг', en: 'tech debt' },
            def: {
                ru: 'Отложенная работа, которую придётся сделать позже и дороже. Проценты платятся временем команды.',
                en: 'Deferred work that will cost more later. The interest is paid in the team\'s time.'
            }
        },
        'graceful-degradation': {
            term: { ru: 'graceful degradation', en: 'graceful degradation' },
            def: {
                ru: 'Предсказуемое поведение системы под перегрузкой. Способ пережить пик, а не способ не чинить причину.',
                en: 'Predictable behaviour under overload. A way to survive a spike, not a way to avoid fixing the cause.'
            }
        },
        'consistency': {
            term: { ru: 'консистентность', en: 'consistency' },
            def: {
                ru: 'Единообразие оформления. С тем, работает ли код, не связано никак.',
                en: 'Uniformity of style. Entirely unrelated to whether the code works.'
            }
        }
    },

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
                ru: 'Три шкалы: <b>Время</b> — бюджет спринта, только убывает. <b>Фокус</b> — силы команды. <b>Доверие</b> — верят ли, что вы дойдёте до релиза. Если к концу дня любая осталась на нуле — спринт закончился не так, как вы планировали.',
                en: 'Three meters: <b>Time</b> is the sprint budget and only ever falls. <b>Focus</b> is the team\'s capacity. <b>Trust</b> is whether anyone believes you will ship. If any of them is still at zero when the day ends, the sprint ends in a way you did not plan.'
            },
            {
                ru: 'Ранг в конце считается по сумме всех трёх шкал. На высший ранг нужно ещё и взять дополнительный объём в предпоследний день — и всё равно успеть.',
                en: 'Your rank is the sum of all three meters at the end. The top rank also requires taking on extra scope on the second-to-last day — and still making it.'
            },
            {
                ru: 'Знак ↯ — быстрое решение. Позже в этом же спринте оно к вам вернётся.',
                en: 'The ↯ mark means a quick fix. Later in the same sprint, it comes back to you.'
            },
            {
                ru: 'В любой день можно спросить AI Ассистента. Он ответит всегда — но дельным его совет бывает примерно в половине случаев. Подчёркнутые термины можно нажать.',
                en: 'On any day you can ask AI Assistant. It always answers — its advice is sound about half the time. Underlined terms are tappable.'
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
        /* Tapping a meter opens this. Each line says what the meter is, what zero
           means, and that it counts toward the final rank — the three things the
           board never told anyone. */
        meterHelp: {
            t: {
                ru: 'Бюджет спринта. Начинается полным и только убывает — вернуть его нельзя. Ноль означает, что дедлайн наступил раньше релиза. В конце идёт в зачёт ранга.',
                en: 'The sprint budget. Starts full and only falls — there is no way back up. Zero means the deadline arrived before the release. Counts toward your final rank.'
            },
            f: {
                ru: 'Силы команды. Начинается не с максимума, тратится на переработках и авралах, восстанавливается спокойной работой. Ноль — команда выгорела. В конце идёт в зачёт ранга.',
                en: 'The team\'s capacity. Starts below maximum, drains on overtime and firefighting, recovers with calm work. Zero means the team burned out. Counts toward your final rank.'
            },
            r: {
                ru: 'Верят ли, что вы дойдёте до релиза. Начинается низким — доверие ещё нужно заработать, и его легко потерять молчанием. Ноль — проект закрыли. В конце идёт в зачёт ранга.',
                en: 'Whether anyone believes you will ship. Starts low — trust has to be earned, and silence loses it fast. Zero means the project was cancelled. Counts toward your final rank.'
            }
        },
        meterHelpHint: { ru: 'Нажмите на шкалу — что это значит', en: 'Tap a meter to see what it means' },
        nextBtn: { ru: 'Следующий день', en: 'Next day' },
        resultBtn: { ru: 'Посмотреть итог', en: 'See the result' },
        shipNowBtn: { ru: 'Зарелизить как есть', en: 'Ship it as is' },
        /* The chips next to the button already price this move. The hint says what
           the price is for — the part the numbers cannot say. */
        shipNowHint: {
            ru: 'Команда и заказчик прочитают это как «проект бросили» — и тем дороже, чем раньше вы уйдёте.',
            en: 'The team and the stakeholder will read it as walking out on the project — and the earlier you go, the more it costs.'
        },
        shipNowDebtHint: {
            ru: 'Сначала разберитесь с тем, что вернулось после быстрого решения.',
            en: 'First deal with what came back from the quick fix.'
        },
        debtBadge: { ru: 'быстрое решение', en: 'quick fix' },
        debtReturnBadge: {
            ru: '↯ Вернулось быстрое решение',
            en: '↯ The quick fix came back'
        },
        aiTag: { ru: 'AI Ассистент советует', en: 'AI Assistant advises' },
        askAiBtn: { ru: 'Спросить AI Ассистента', en: 'Ask AI Assistant' },
        aiTyping: { ru: 'печатает…', en: 'typing…' },
        aiThinking: [
            { ru: 'Обращаюсь к нейросети', en: 'Querying the neural network' },
            { ru: 'Анализирую контекст спринта', en: 'Analyzing the sprint context' },
            { ru: 'Сверяюсь с лучшими практиками', en: 'Checking against best practices' },
            { ru: 'Строю вектор рекомендации', en: 'Building a recommendation vector' }
        ],
        aiPicks: { ru: 'Рекомендует', en: 'Recommends' },
        aiPickMark: { ru: 'выбор ассистента', en: 'the assistant\'s pick' },
        bestLabel: { ru: 'Лучший результат', en: 'Best result' },
        againBtn: { ru: 'Ещё раз', en: 'Play again' },
        rankLabel: { ru: 'Ранг', en: 'Rank' },
        reportLabel: { ru: 'Как это выглядело со стороны', en: 'How it looked from outside' },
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

    /* Day 1, day 9 and day 10 are always these slots — but each slot holds several
       cards and a run draws one from each, so the opening and the two closing beats
       are not the same every time. Index 0 of every slot is the original card.
       Every `scope` variant must carry exactly one option with `scope: true`: that
       flag is the only gate on the top rank. */
    scripted: {
        kickoff: [
            {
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
                ],
                ai: {
                    real: false,
                    points: 1,
                    statement: {
                        ru: 'Начинайте писать код сегодня, требования уточните по ходу — это и есть {{agile}}.',
                        en: 'Start writing code today and clarify the requirements as you go — that is what {{agile}} means.'
                    },
                    whyRight: {
                        ru: 'Верно отклонили. {{agile}} — это менять решение по обратной связи, а не не иметь решения. «Уточним по ходу» — отсутствие критериев готовности, а не гибкость.',
                        en: 'Correctly rejected. {{agile}} means changing your decision on feedback, not having no decision. "We will clarify as we go" is an absence of done-criteria, not flexibility.'
                    },
                    whyWrong: {
                        ru: 'Начали без критериев готовности. К середине недели выяснилось, что «готово» каждый в команде понимает по-своему.',
                        en: 'You started with no done-criteria. By midweek it turned out every person on the team meant something different by "done."'
                    }
                }
            },
            {
                id: 'kickoff-spec',
                title: { ru: 'Спецификация на сорок страниц', en: 'A forty-page spec' },
                text: {
                    ru: 'Задача пришла с подробным документом, который написал человек, уволившийся в прошлом квартале. Половина пунктов начинается со слова «желательно».',
                    en: 'The task arrived with a detailed document written by someone who left last quarter. Half the items begin with the word "ideally."'
                },
                options: [
                    {
                        label: { ru: 'Прочитать и отделить обязательное от желательного', en: 'Read it and separate the must-haves from the ideallys' },
                        c: { t: -13, f: 6, r: 2 },
                        result: {
                            ru: 'К обеду из сорока страниц осталось четыре пункта. Остальное никто не вспомнил ни разу за спринт.',
                            en: 'By lunchtime the forty pages were four items. Nobody mentioned the rest once all sprint.'
                        }
                    },
                    {
                        label: { ru: 'Взять первые пять пунктов и начать', en: 'Take the first five items and start' },
                        c: { t: -4, f: -4, r: 7 },
                        debt: true,
                        result: {
                            ru: 'Работа пошла сразу. Что документ был отсортирован по дате внесения, а не по важности, выяснилось позже.',
                            en: 'Work started immediately. That the document was sorted by date added rather than by importance came up later.'
                        }
                    },
                    {
                        label: { ru: 'Спросить команду, что из этого уже делали', en: 'Ask the team which of this already exists' },
                        c: { t: -7, f: 9, r: -3 },
                        result: {
                            ru: 'Треть документа была реализована два года назад и работает. Об этом не знал никто, включая автора.',
                            en: 'A third of the document was built two years ago and works. Nobody knew, including its author.'
                        }
                    }
                ],
                ai: {
                    real: true,
                    points: 0,
                    statement: {
                        ru: 'Сорок страниц — это список пожеланий, а не требования. Отделите то, без чего демо не состоится, и примените {{yagni}} к остальному.',
                        en: 'Forty pages is a wish list, not a set of requirements. Separate out what the demo cannot happen without, and apply {{yagni}} to the rest.'
                    },
                    whyRight: {
                        ru: 'Совет был дельный, и вы его взяли. Документ никто не защищал — его автора не было в компании уже полгода.',
                        en: 'Sound advice, and you took it. Nobody was defending the document — its author had been gone for six months.'
                    },
                    whyWrong: {
                        ru: 'А совет был дельный. Вы отнеслись к документу как к контракту, хотя подписать его было уже некому.',
                        en: 'That advice was actually sound. You treated the document as a contract, though there was nobody left to sign it.'
                    }
                }
            },
            {
                id: 'kickoff-decided',
                title: { ru: 'Решение уже принято', en: 'The decision is already made' },
                text: {
                    ru: 'Заказчик приходит не с задачей, а с готовым решением: «нужен бот в телеграме, вот такой». Какую проблему бот решает, не сказано.',
                    en: 'The stakeholder arrives not with a problem but with a finished solution: "we need a Telegram bot, like this." Which problem the bot solves goes unmentioned.'
                },
                options: [
                    {
                        label: { ru: 'Выяснить, какую проблему это должно решить', en: 'Find out which problem this is meant to solve' },
                        c: { t: -10, f: 8, r: -2 },
                        result: {
                            ru: 'Проблема оказалась в том, что отчёт приходит на почту в неудобное время. Бот для этого не нужен.',
                            en: 'The problem turned out to be a report arriving by email at an awkward hour. That does not need a bot.'
                        }
                    },
                    {
                        label: { ru: 'Сделать ровно как просят', en: 'Build exactly what was asked for' },
                        c: { t: -6, f: -4, r: 9 },
                        debt: true,
                        result: {
                            ru: 'Заказчик доволен: его услышали. Через неделю выяснится, что бот решает не ту задачу — но это будет через неделю.',
                            en: 'The stakeholder is pleased at being heard. In a week it will turn out the bot solves the wrong problem — but that is in a week.'
                        }
                    },
                    {
                        label: { ru: 'Предложить свой вариант вместо этого', en: 'Propose your own approach instead' },
                        c: { t: -9, f: 2, r: -9 },
                        result: {
                            ru: 'Ваш вариант лучше и вы это доказали. Заказчик запомнил не аргумент, а что его решение забраковали при команде.',
                            en: 'Your approach is better and you proved it. What the stakeholder remembered was not the argument but being overruled in front of the team.'
                        }
                    }
                ]
            }
        ],

        scope: [
            {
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
                ],
                /* The trap that matters most: sound-sounding advice that talks the
                   player out of the only route to the top rank. */
                ai: {
                    real: false,
                    points: 1,
                    statement: {
                        ru: 'Откажите. За день до релиза действует {{scope-freeze}} — любые новые требования сейчас это риск срыва.',
                        en: 'Refuse. A day before release, {{scope-freeze}} applies — any new requirement now is a risk to the date.'
                    },
                    whyRight: {
                        ru: 'Верно отклонили. {{scope-freeze}} защищает срок, когда запаса уже нет. Если запас есть — это просто отказ от пользы, за который никто не похвалит.',
                        en: 'Correctly rejected. {{scope-freeze}} protects the date when there is no buffer left. When there is buffer, it is just declining value, and nobody thanks you for that.'
                    },
                    whyWrong: {
                        ru: 'Отказали по инструкции. Правило было применено верно — к чужой ситуации: запас у вас оставался, и заказчик это видел.',
                        en: 'You refused by the book. The rule was applied correctly — to somebody else\'s situation: you still had buffer, and the stakeholder could see it.'
                    }
                }
            },
            {
                id: 'scope-director',
                title: { ru: 'Показывать будут директору', en: 'The director will be watching' },
                text: {
                    ru: 'Демо внезапно повысили в статусе: придёт директор. Один экран, которого нет, превратил бы показ из отчёта в разговор о следующем квартале.',
                    en: 'The demo was suddenly promoted: the director is coming. One screen you have not built would turn the session from a status report into a conversation about next quarter.'
                },
                options: [
                    {
                        label: { ru: 'Сделать этот экран', en: 'Build that screen' },
                        c: { t: -20, f: -9, r: 17 },
                        scope: true,
                        result: {
                            ru: 'Успели к утру. Разговор ушёл туда, куда вы хотели, и вопрос о ресурсах на следующий квартал задали вам.',
                            en: 'Done by morning. The conversation went where you wanted it, and the question about next quarter\'s resources was addressed to you.'
                        }
                    },
                    {
                        label: { ru: 'Показать как есть и рассказать план словами', en: 'Show what exists and describe the plan out loud' },
                        c: { t: -5, f: 5, r: -15 },
                        result: {
                            ru: 'Показали честно. Директор кивнул, поблагодарил и следующие сорок минут говорил о другом проекте.',
                            en: 'You showed it honestly. The director nodded, said thank you, and spent the next forty minutes on a different project.'
                        }
                    }
                ],
                ai: {
                    real: true,
                    points: 0,
                    statement: {
                        ru: 'Если запас времени есть — берите. Показ директору бывает раз в квартал, а экран потом всё равно придётся сделать.',
                        en: 'If you still have time buffer, take it. A session with the director happens once a quarter; the screen has to be built either way.'
                    },
                    whyRight: {
                        ru: 'Совет был дельный, и вы его взяли. Работа была всё равно запланирована — вопрос стоял только о том, увидит ли её кто-то, кто решает.',
                        en: 'Sound advice, and you took it. The work was on the plan regardless — the only question was whether anyone who decides things would see it.'
                    },
                    whyWrong: {
                        ru: 'А совет был дельный. Экран вы всё равно сделаете в следующем спринте — только показывать его будет уже некому.',
                        en: 'That advice was actually sound. You will build the screen next sprint anyway — there just will not be anyone in the room for it.'
                    }
                }
            },
            {
                id: 'scope-math',
                title: { ru: 'Ошибка в расчётах', en: 'A mistake in the numbers' },
                text: {
                    ru: 'За день до релиза кто-то замечает: формула считает не то. Ошибка была с самого начала, цифры на всех экранах неверные. Чинить — значит трогать ядро.',
                    en: 'A day before release, someone notices the formula computes the wrong thing. The error was there from the start, so every screen shows wrong numbers. Fixing it means touching the core.'
                },
                options: [
                    {
                        label: { ru: 'Починить как следует и пересчитать всё', en: 'Fix it properly and recompute everything' },
                        c: { t: -21, f: -7, r: 15 },
                        scope: true,
                        result: {
                            ru: 'Ночь на пересчёт. Зато инструмент показывает то, что обещает, — а это, оказывается, и есть вся его ценность.',
                            en: 'A night of recomputation. In exchange the tool shows what it promises — which turns out to be the whole of its value.'
                        }
                    },
                    {
                        label: { ru: 'Поправить отображение, пересчёт после релиза', en: 'Patch the display, recompute after release' },
                        c: { t: -6, f: 4, r: -14 },
                        result: {
                            ru: 'На экранах теперь правильные числа. В выгрузках — прежние. Кто-то это заметит, вопрос только когда.',
                            en: 'The screens show the right numbers now. The exports still do not. Someone will notice; the only question is when.'
                        }
                    }
                ]
            }
        ],

        ship: [
            {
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
                ],
                ai: {
                    real: true,
                    points: 0,
                    statement: {
                        ru: 'Приложите к релизу короткую инструкцию. Инструмент, которым не знают как пользоваться, поставленным не считается.',
                        en: 'Ship a short guide with the release. A tool nobody knows how to use does not count as delivered.'
                    },
                    whyRight: {
                        ru: 'Совет был дельный, и вы его взяли. Полчаса текста превращают выкатку в поставку.',
                        en: 'Sound advice, and you took it. Half an hour of writing turns a deployment into a delivery.'
                    },
                    whyWrong: {
                        ru: 'А совет был дельный. Код доехал до людей, понимание — нет.',
                        en: 'That advice was actually sound. The code reached people; the understanding did not.'
                    }
                }
            },
            {
                id: 'ship-who',
                title: { ru: 'Кто нажимает кнопку', en: 'Who presses the button' },
                text: {
                    ru: 'Всё готово к выкатке. Вы знаете процедуру наизусть, потому что все прошлые разы её выполняли вы.',
                    en: 'Everything is ready to deploy. You know the procedure by heart, because every previous time it was you who ran it.'
                },
                options: [
                    {
                        label: { ru: 'Пусть выкатывает команда, вы рядом', en: 'Let the team deploy it, you sit alongside' },
                        c: { t: -9, f: 8, r: 6 },
                        result: {
                            ru: 'Вышло на двадцать минут дольше и с двумя вопросами. Теперь это умеют трое, а не один.',
                            en: 'It took twenty minutes longer and raised two questions. Three people can do it now instead of one.'
                        }
                    },
                    {
                        label: { ru: 'Выкатить самому — так быстрее и надёжнее', en: 'Deploy it yourself — faster and safer' },
                        c: { t: -5, f: -3, r: 8 },
                        result: {
                            ru: 'Чисто, быстро, без сюрпризов. И по-прежнему ровно один человек в компании умеет это делать.',
                            en: 'Clean, fast, no surprises. And still exactly one person in the company can do it.'
                        }
                    },
                    {
                        label: { ru: 'Отдать инструкцию и уйти домой', en: 'Hand over the runbook and go home' },
                        c: { t: -3, f: 2, r: -12 },
                        result: {
                            ru: 'Выкатили без вас. Два часа переписки и один откат, о котором вы узнали утром.',
                            en: 'They deployed without you. Two hours of messages and one rollback you heard about in the morning.'
                        }
                    }
                ],
                ai: {
                    real: true,
                    points: 0,
                    statement: {
                        ru: 'Пусть выкатывает команда, а вы будьте рядом. Релиз, который умеет делать один человек, — это не релиз, а зависимость.',
                        en: 'Let the team deploy while you sit alongside. A release only one person can perform is not a release, it is a dependency.'
                    },
                    whyRight: {
                        ru: 'Совет был дельный, и вы его взяли. Двадцать лишних минут купили вам отпуск, который не придётся прерывать.',
                        en: 'Sound advice, and you took it. Twenty extra minutes bought you a holiday you will not have to interrupt.'
                    },
                    whyWrong: {
                        ru: 'А совет был дельный. Вы сделали это быстрее всех — и остались единственным, кто может это сделать.',
                        en: 'That advice was actually sound. You did it faster than anyone — and remain the only one who can.'
                    }
                }
            },
            {
                id: 'ship-check',
                title: { ru: 'Последняя проверка', en: 'The last check' },
                text: {
                    ru: 'Тесты зелёные, всё собрано. При этом на настоящих данных инструмент не запускали ни разу — только на подготовленных.',
                    en: 'Tests are green, everything is built. The tool has never once been run on real data, though — only on prepared fixtures.'
                },
                options: [
                    {
                        label: { ru: 'Прогнать на боевых данных перед выкаткой', en: 'Run it on production data before deploying' },
                        c: { t: -9, f: -5, r: 13 },
                        result: {
                            ru: 'Нашлись две записи, на которых всё падало. В тестовых данных таких не было, потому что их придумывали люди.',
                            en: 'Two records made it fall over. The fixtures had nothing like them, because fixtures are written by people.'
                        }
                    },
                    {
                        label: { ru: 'Выкатывать — тесты же зелёные', en: 'Deploy it — the tests are green' },
                        c: { t: -3, f: 3, r: -13 },
                        result: {
                            ru: 'Выкатили. Первое падение случилось на седьмой минуте, на записи, которую никто не предусмотрел.',
                            en: 'Deployed. The first crash came seven minutes in, on a record nobody had anticipated.'
                        }
                    }
                ],
                ai: {
                    real: false,
                    points: 1,
                    statement: {
                        ru: 'Выкатывайте. Прогон на боевых данных дублирует покрытие: если {{data-contract}} соблюдён, поведение будет тем же.',
                        en: 'Deploy. A production-data run duplicates your coverage: if the {{data-contract}} holds, the behaviour will be identical.'
                    },
                    whyRight: {
                        ru: 'Верно отклонили. {{data-contract}} описывает форму данных, а не всё их разнообразие. Тесты проверяют то, что вы придумали; продакшен — то, что вы не придумали.',
                        en: 'Correctly rejected. A {{data-contract}} describes the shape of the data, not the range of it. Tests check what you imagined; production checks what you did not.'
                    },
                    whyWrong: {
                        ru: 'Формально верно, практически нет. {{data-contract}} соблюдался — просто в реальных данных были значения, которых никто не закладывал в тесты.',
                        en: 'Formally true, practically not. The {{data-contract}} did hold — the real data simply contained values nobody had put in a test.'
                    }
                }
            }
        ]
    },

    /* Situation deck for days 2-8. */
    cards: [
        {
            id: 'demo',
            stakes: 2,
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
            ],
            ai: {
                real: false,
                points: 1,
                statement: {
                    ru: 'Соберите кликабельный {{prototype}} — на демо показывают видение, а не реализацию.',
                    en: 'Put together a clickable {{prototype}} — a demo is about showing the vision, not the implementation.'
                },
                whyRight: {
                    ru: 'Верно отклонили. Показать видение можно и честно; проблема {{prototype}} в том, что зал запоминает его как готовое.',
                    en: 'Correctly rejected. You can show the vision honestly; the trouble with a {{prototype}} is that the room remembers it as finished.'
                },
                whyWrong: {
                    ru: 'Показали видение. Зал запомнил его как готовый продукт и назначил срок исходя из увиденного.',
                    en: 'You showed the vision. The room remembered it as a finished product and set a date based on what it saw.'
                }
            }
        },
        {
            id: 'outage',
            stakes: 3,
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
            ],
            ai: {
                real: true,
                points: 0,
                statement: {
                    ru: 'Чините причину, а не симптом. Перезапуск и {{retry}} прячут проблему, {{data-contract}} её убирает.',
                    en: 'Fix the cause, not the symptom. A restart and {{retry}} hide the problem; a {{data-contract}} removes it.'
                },
                whyRight: {
                    ru: 'Совет был дельный, и вы его взяли. Причина закрыта — этот сервис больше не будет вашей проблемой по средам.',
                    en: 'Sound advice, and you took it. The cause is closed — that service will not be your Wednesday problem any more.'
                },
                whyWrong: {
                    ru: 'А совет был дельный. Подняли за минуту, и теперь падает раз в неделю — тихо и по три раза подряд.',
                    en: 'That advice was actually sound. Back up in a minute, and now it fails once a week — quietly, three times in a row.'
                }
            }
        },
        {
            id: 'meeting',
            stakes: 1,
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
            stakes: 2,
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
            ],
            ai: {
                real: true,
                points: 0,
                statement: {
                    ru: 'Разберите протокол и запишите схему. День на воспроизводимое понимание дешевле недели отладки вслепую.',
                    en: 'Read the protocol and write down the schema. A day spent on reproducible understanding beats a week of debugging blind.'
                },
                whyRight: {
                    ru: 'Совет был дельный, и вы его взяли. Схема осталась команде — следующая интеграция начнётся не с нуля.',
                    en: 'Sound advice, and you took it. The schema stays with the team — the next integration will not start from zero.'
                },
                whyWrong: {
                    ru: 'А совет был дельный. Интеграция работает, и никто в команде не может сказать, почему именно.',
                    en: 'That advice was actually sound. The integration works, and nobody on the team can say exactly why.'
                }
            }
        },
        {
            id: 'intern',
            stakes: 1,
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
            stakes: 1,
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
            ],
            ai: {
                real: false,
                points: 0,
                statement: {
                    ru: 'Не автоматизируйте раньше времени — {{yagni}}. Выгрузите руками за полчаса.',
                    en: 'Do not automate prematurely — {{yagni}}. Just export it by hand in half an hour.'
                },
                whyRight: {
                    ru: 'Верно отклонили. {{yagni}} — про гипотетические потребности. Третий одинаковый запрос за месяц гипотетическим уже не является.',
                    en: 'Correctly rejected. {{yagni}} is about hypothetical needs. A third identical request in a month is no longer hypothetical.'
                },
                whyWrong: {
                    ru: 'Правило верное, случай не тот. {{yagni}} останавливает от построенного впрок, а не от четвёртой выгрузки руками.',
                    en: 'Right rule, wrong case. {{yagni}} stops you building for a future that may not come, not from doing the fourth manual export.'
                }
            }
        },
        {
            id: 'privacy',
            stakes: 3,
            title: { ru: 'Вопрос от юриста', en: 'A question from legal' },
            text: {
                ru: 'В инструменте видны {{personal-data}} сотрудников. Юрист спрашивает, кто и зачем имеет к ним доступ.',
                en: 'The tool exposes employees\' {{personal-data}}. Legal is asking who has access to it and why.'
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
            stakes: 1,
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
            ],
            ai: {
                real: true,
                points: 2,
                statement: {
                    ru: 'Спросите, какую конкретную боль снимает рефакторинг. «Невозможно поддерживать» — это не требование.',
                    en: 'Ask which concrete pain the refactor removes. "Impossible to maintain" is not a requirement.'
                },
                whyRight: {
                    ru: 'Совет был дельный, и вы его взяли. Один вопрос превратил переписывание модуля в починку одной функции.',
                    en: 'Sound advice, and you took it. One question turned a module rewrite into a one-function fix.'
                },
                whyWrong: {
                    ru: 'А совет был дельный. Вопрос стоил бы пяти минут и сэкономил бы всё остальное.',
                    en: 'That advice was actually sound. The question would have cost five minutes and saved everything else.'
                }
            }
        },
        {
            id: 'metric',
            stakes: 3,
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
            ],
            ai: {
                real: false,
                points: 1,
                statement: {
                    ru: 'Метрика — сигнал к действию. Реагируйте немедленно: {{data-driven}}-культура требует скорости.',
                    en: 'A metric is a call to action. Respond immediately — a {{data-driven}} culture demands speed.'
                },
                whyRight: {
                    ru: 'Верно отклонили. {{data-driven}} ничего не говорит о том, проверены ли сами данные. Сначала проверяют прибор, потом показания.',
                    en: 'Correctly rejected. {{data-driven}} says nothing about whether the data was checked. You verify the instrument before the reading.'
                },
                whyWrong: {
                    ru: 'Отреагировали быстро и на несуществующую проблему. {{data-driven}} без проверки данных — это просто driven.',
                    en: 'You responded fast, to a problem that did not exist. {{data-driven}} without checking the data is just driven.'
                }
            }
        },
        {
            id: 'competitor',
            stakes: 2,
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
            ],
            ai: {
                real: false,
                points: 1,
                statement: {
                    ru: 'Предлагаю проактивно {{synergy}} {{cross-functional}} ценности конкурента через {{ai-first}}-майндсет: копируйте интерфейс целиком.',
                    en: 'I suggest we proactively {{synergy}} the competitor\'s {{cross-functional}} values through an {{ai-first}} mindset: copy the whole interface.'
                },
                whyRight: {
                    ru: 'Верно отклонили. Ни одного существительного, за которое можно взяться руками — и рекомендация, не связанная с вашей задачей.',
                    en: 'Correctly rejected. Not a single noun you can put your hands on, and a recommendation unrelated to your actual problem.'
                },
                whyWrong: {
                    ru: 'Скопировали. Проактивно, кросс-функционально и совершенно не туда: их продукт решает другую задачу.',
                    en: 'You copied it. Proactively, cross-functionally, and in entirely the wrong direction: their product solves a different problem.'
                }
            }
        },
        {
            id: 'nightrelease',
            stakes: 3,
            title: { ru: 'Релиз ночью', en: 'A release at night' },
            text: {
                ru: 'Есть готовый кусок, который можно выкатить сегодня ночью — пользователей нет, риска меньше. Команда уже двенадцать часов на ногах.',
                en: 'There is a finished chunk you could push tonight — no users online, less risk. The team has been up for twelve hours.'
            },
            options: [
                {
                    label: { ru: 'Выкатывать сейчас, пока всё в голове', en: 'Push it now, while it is all still in your head' },
                    c: { t: -4, f: -14, r: 6 },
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
            stakes: 2,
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
            ],
            ai: {
                real: true,
                points: 0,
                statement: {
                    ru: 'Бросайте всё. Сорок минут с тем, кто будет этим пользоваться, стоят дороже любых сорока минут кода.',
                    en: 'Drop everything. Forty minutes with the person who will use this is worth more than any forty minutes of code.'
                },
                whyRight: {
                    ru: 'Совет был дельный, и вы его взяли. Две фичи из плана оказались лишними — это окупило разговор ещё до его конца.',
                    en: 'Sound advice, and you took it. Two planned features turned out to be unnecessary, which paid for the conversation before it ended.'
                },
                whyWrong: {
                    ru: 'А совет был дельный. Задачу дописали правильно. Нужна ли она была — так и не проверили.',
                    en: 'That advice was actually sound. The task was finished correctly. Whether it was needed went unchecked.'
                }
            }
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
            ],
            ai: {
                real: true,
                points: 0,
                statement: {
                    ru: 'Переделайте нормально. Вторая подпорка на том же месте — это уже не экономия, а {{tech-debt}} с процентами.',
                    en: 'Redo it properly. A second prop in the same place is no longer a saving, it is {{tech-debt}} with interest.'
                },
                whyRight: {
                    ru: 'Совет был дельный, и вы его взяли. Дорого один раз — вместо дёшево каждый следующий.',
                    en: 'Sound advice, and you took it. Expensive once, instead of cheap every time after.'
                },
                whyWrong: {
                    ru: 'А совет был дельный. Подпёрли второй раз, проценты по {{tech-debt}} никуда не делись.',
                    en: 'That advice was actually sound. You propped it up a second time; the interest on the {{tech-debt}} did not go anywhere.'
                }
            }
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
            ],
            ai: {
                real: false,
                points: 1,
                statement: {
                    ru: 'Ограничьте объём и поднимите таймауты — это {{graceful-degradation}}, система должна деградировать предсказуемо.',
                    en: 'Cap the volume and raise the timeouts — that is {{graceful-degradation}}, a system should degrade predictably.'
                },
                whyRight: {
                    ru: 'Верно отклонили. {{graceful-degradation}} — способ пережить пик, а не способ не чинить причину. Пик у вас — это обычный вторник.',
                    en: 'Correctly rejected. {{graceful-degradation}} is a way to survive a spike, not a way to avoid fixing the cause. Your spike is an ordinary Tuesday.'
                },
                whyWrong: {
                    ru: 'Термин настоящий, применение — нет. Вы не пережили пик, вы объявили нормой то, что раньше считалось отказом.',
                    en: 'Real term, wrong application. You did not survive a spike; you redefined a failure as the expected behaviour.'
                }
            }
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
            ],
            ai: {
                real: true,
                points: 0,
                statement: {
                    ru: 'Сядьте и разберитесь. Кусок, который никто не может объяснить, обходится команде дороже, чем день на его разбор.',
                    en: 'Sit down and work it out. A chunk nobody can explain costs the team more than a day of working it out.'
                },
                whyRight: {
                    ru: 'Совет был дельный, и вы его взяли. Оказалось проще, чем выглядело — как обычно и бывает.',
                    en: 'Sound advice, and you took it. Simpler than it looked, as it usually is.'
                },
                whyWrong: {
                    ru: 'А совет был дельный. Обошли сбоку — и теперь необъяснимых мест стало два.',
                    en: 'That advice was actually sound. You routed around it, and now there are two places nobody can explain.'
                }
            }
        },
        {
            id: 'debt-ai',
            title: { ru: 'Ассистент навёл порядок', en: 'The assistant tidied up' },
            text: {
                ru: 'AI Ассистент проактивно оптимизировал конфиг, который вы разрешили ему трогать. Половина переменных переименована «для консистентности».',
                en: 'AI Assistant proactively optimized the config you let it touch. Half the variables are renamed "for consistency."'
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
            ],
            /* The one card where the assistant is advising on its own work. */
            ai: {
                real: false,
                points: 1,
                statement: {
                    ru: 'Мои изменения повышают {{consistency}} кодовой базы. Рекомендую оставить как есть.',
                    en: 'My changes improve the {{consistency}} of the codebase. I recommend keeping them as they are.'
                },
                whyRight: {
                    ru: 'Верно отклонили. {{consistency}} к работоспособности отношения не имеет — а совет давал тот, кто эти изменения и внёс.',
                    en: 'Correctly rejected. {{consistency}} has nothing to do with whether the code runs — and the advice came from whoever made the changes.'
                },
                whyWrong: {
                    ru: 'Вы спросили автора изменений, стоит ли оставлять его изменения. Он ответил утвердительно.',
                    en: 'You asked the author of the changes whether the changes should stay. They said yes.'
                }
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
        },

        /* Report card. One line per meter by band, so two runs with the same rank
           still read differently. Bands are low / mid / high by percent of max. */
        meterVerdict: {
            t: [
                { ru: 'Времени не осталось совсем — успели впритык, и вы это знаете.', en: 'No time left at all — you made it by a hair, and you know it.' },
                { ru: 'Запас времени съеден почти весь, но срок не двигали ни разу.', en: 'Almost the whole time buffer is gone, but you never moved the date.' },
                { ru: 'Времени осталось прилично: этот спринт мог бы взять ещё объём.', en: 'A healthy amount of time left: this sprint could have taken more scope.' }
            ],
            f: [
                { ru: 'Команда выжата досуха. Следующий спринт начнётся с восстановления, а не с работы.', en: 'The team is wrung out. The next sprint will start with recovery, not with work.' },
                { ru: 'Команда устала, но держится. Пара спокойных дней — и как новая.', en: 'The team is tired but standing. A couple of calm days and they are back.' },
                { ru: 'Команда в порядке — энергии хватит ещё на пару таких проектов.', en: 'The team is fine — enough energy left for another couple of projects like this.' }
            ],
            r: [
                { ru: 'Заказчик до сих пор не уверен, что всё это вообще существует.', en: 'The stakeholder is still not convinced any of this exists.' },
                { ru: 'Заказчик спокоен. Восторга нет, претензий тоже.', en: 'The stakeholder is calm. No delight, no complaints either.' },
                { ru: 'Заказчик на вашей стороне — теперь вам верят авансом.', en: 'The stakeholder is on your side — they now trust you in advance.' }
            ]
        },

        /* Extra lines assembled from what the run actually did. {n} is a count. */
        notes: {
            scopeTaken: {
                ru: 'Взяли лишний объём за день до релиза — и всё равно успели.',
                en: 'You took extra scope the day before release — and still made it.'
            },
            scopeRefused: {
                ru: 'Отказали в последней просьбе. Решение защищаемое, но заказчик его запомнил.',
                en: 'You turned down the last request. A defensible call, and one the stakeholder remembered.'
            },
            debtNone: {
                ru: 'Ни одно быстрое решение не вернулось обратно — их просто не было.',
                en: 'Not one quick fix came back — there were none to come back.'
            },
            debtSome: {
                ru: 'Быстрых решений вернулось обратно: {n}.',
                en: 'Quick fixes that came back to you: {n}.'
            },
            aiNever: {
                ru: 'К ассистенту не обратились ни разу за весь спринт. Возможно, и правильно.',
                en: 'You did not ask the assistant once all sprint. Possibly the right call.'
            },
            aiUsed: {
                ru: 'Ассистент: спросили {n} раз, послушались {a}, распознали верно {b}.',
                en: 'Assistant: asked {n} times, followed {a}, judged correctly {b}.'
            },
            early: {
                ru: 'Ушли на {n}-й день из десяти. Оставшиеся дни команда и заказчик записали не на ваш счёт.',
                en: 'You walked on day {n} of ten. The days you did not play went down on somebody else\'s ledger, not yours.'
            }
        }
    }
};
