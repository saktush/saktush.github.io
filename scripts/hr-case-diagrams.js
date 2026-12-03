/* Render repository-authored flowcharts. The article keeps a text fallback. */
const root = document.documentElement;
const narrowScreen = window.matchMedia('(max-width: 760px)');
const figures = document.querySelectorAll('[data-hr-diagram]');
const sources = {
    ru: {
        runtime: `
            Input["HR-таблица"] --> Events["Выбор событий"]
            Calendar["Рабочий календарь"] --> Events
            Events --> Compose["Сборка сообщения"]
            Templates["Шаблоны и картинки"] --> Compose
            Compose --> Slack["Пост в Slack"]
            Slack -. Подтверждение .-> Journal["Журнал отправки"]
            class Input,Calendar,Templates source
            class Slack,Journal result
        `,
        development: `
            Rules["Я · правила и сценарии"] --> Agent["ИИ-агент · код и тесты"]
            Agent --> Review["Я · проверка в n8n и Slack"]
            Review -. Правки .-> Agent
            class Rules source
            class Review result
        `,
    },
    en: {
        runtime: `
            Input["HR table"] --> Events["Select occasions"]
            Calendar["Work calendar"] --> Events
            Events --> Compose["Build message"]
            Templates["Templates and images"] --> Compose
            Compose --> Slack["Post to Slack"]
            Slack -. Confirmation .-> Journal["Delivery log"]
            class Input,Calendar,Templates source
            class Slack,Journal result
        `,
        development: `
            Rules["Me · rules and scenarios"] --> Agent["AI agent · code and tests"]
            Agent --> Review["Me · review in n8n and Slack"]
            Review -. Revisions .-> Agent
            class Rules source
            class Review result
        `,
    },
};

let renderId = 0;
let queue = Promise.resolve();

import('https://cdn.jsdelivr.net/npm/mermaid@12.4.1/dist/mermaid.esm.min.mjs')
    .then(({ default: mermaid }) => {
        function requestRender() {
            const id = ++renderId;
            queue = queue.then(async () => {
                if (id !== renderId) return;
                const lang = root.lang === 'en' ? 'en' : 'ru';
                const dark = root.dataset.theme === 'dark';
                const direction = narrowScreen.matches ? 'TD' : 'LR';
                mermaid.initialize({
                    startOnLoad: false,
                    securityLevel: 'strict',
                    theme: 'base',
                    fontFamily: 'system-ui, sans-serif',
                    flowchart: { htmlLabels: false, curve: 'basis', nodeSpacing: 22, rankSpacing: 30 },
                    themeVariables: {
                        primaryColor: dark ? '#262d28' : '#f0f4f1',
                        primaryBorderColor: dark ? '#67806f' : '#789783',
                        primaryTextColor: dark ? '#f0f0ee' : '#171717',
                        lineColor: dark ? '#a8c6b3' : '#426a51',
                        edgeLabelBackground: dark ? '#262624' : '#ffffff',
                    },
                });
                const style = dark
                    ? 'classDef source fill:#263638,stroke:#779d9f;\nclassDef result fill:#253b2d,stroke:#78ad87;'
                    : 'classDef source fill:#eaf3f4,stroke:#5a8185;\nclassDef result fill:#e3f2e7,stroke:#4e855c;';

                for (const figure of figures) {
                    if (id !== renderId) return;
                    const name = figure.dataset.hrDiagram;
                    const target = figure.querySelector('.hr-case-diagram');
                    const summary = figure.querySelector('.hr-case-diagram-summary');
                    try {
                        const { svg } = await mermaid.render(
                            `hr-${name}-${id}`, `flowchart ${direction}\n${sources[lang][name]}\n${style}`
                        );
                        if (id !== renderId) return;
                        target.innerHTML = svg;
                        target.hidden = false;
                        summary.classList.add('hr-case-diagram-summary-rendered');
                    } catch (error) {
                        target.hidden = true;
                        summary.classList.remove('hr-case-diagram-summary-rendered');
                        console.warn('Unable to render the HR case diagram', error);
                    }
                }
            });
        }

        new MutationObserver(requestRender).observe(root, {
            attributes: true,
            attributeFilter: ['lang', 'data-theme'],
        });
        narrowScreen.addEventListener('change', requestRender);
        requestRender();
    })
    .catch((error) => console.warn('Mermaid is unavailable. Showing the case diagram summaries.', error));
