# Repository Agent Guide Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Создать точный русскоязычный `AGENTS.md`, достаточный для работы с публичной частью статического сайта без повторного исследования репозитория.

**Architecture:** Один корневой документ описывает устойчивые архитектурные контракты, карту файлов, точки входа, правила изменений и проверки. Он ссылается на исходники как на источник деталей и не вводит новую инфраструктуру.

**Tech Stack:** Markdown, HTML5, CSS, vanilla JavaScript, GitHub Pages, Python `http.server`, Node.js syntax check (опционально).

---

### Task 1: Создать и проверить руководство

**Files:**
- Create: `AGENTS.md`
- Reference: `docs/superpowers/specs/2026-07-29-agents-guide-design.md`

- [x] **Step 1: Создать структуру документа**

Добавить разделы: назначение и стек, быстрый старт, карта проекта, архитектурные контракты, описание каждой страницы, локализация и тема, правила изменений, типовые задачи, проверка и публикация.

- [x] **Step 2: Заполнить проверенными сведениями**

Указать реальные глобальные объекты `window.I18N`, `window.CV`, `window.CHAT`, `window.GAME`, `window.MANUAL`; ключи `cv_lang` и `cv_theme`; порядок загрузки скриптов для каждой HTML-страницы; отсутствие сборки, серверной части и автоматического тестового набора.

- [x] **Step 3: Проверить полноту и границы**

Run:

```bash
rg -n 'index.html|game.html|manual-amneziavpn.html|data/|scripts/|styles.css|cv_lang|cv_theme|window\\.(I18N|CV|CHAT|GAME|MANUAL)' AGENTS.md
```

Expected: присутствуют все публичные точки входа, каталоги, глобальные объекты и общие ключи состояния.

- [x] **Step 4: Проверить качество Markdown**

Run:

```bash
git diff --check
rg -n 'TO[D]O|TB[D]|private/' AGENTS.md
```

Expected: `git diff --check` завершается без вывода; второй поиск не находит совпадений.

- [x] **Step 5: Проверить команды, рекомендуемые агентам**

Run:

```bash
python3 -m http.server --help
node --check data/i18n.js
node --check data/cv.js
node --check data/chat.js
node --check data/game.js
node --check data/manual.js
node --check scripts/main.js
node --check scripts/gate.js
node --check scripts/game.js
node --check scripts/manual.js
```

Expected: доступна справка HTTP-сервера; все JS-файлы проходят синтаксическую проверку при установленном Node.js.

- [x] **Step 6: Зафиксировать результат**

```bash
git add AGENTS.md docs/superpowers/plans/2026-07-29-agents-guide.md
git commit -m "docs: add repository agent guide"
```
