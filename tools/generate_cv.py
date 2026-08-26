#!/usr/bin/env python3
"""Generate the public RU/EN CV PDF.

Build-time requirements only (the static site has no runtime dependency):
    python3 -m venv /tmp/saktush-cv-venv
    /tmp/saktush-cv-venv/bin/pip install reportlab pypdf
    /tmp/saktush-cv-venv/bin/python tools/generate_cv.py
"""

from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "sergey-blashkevich-cv.pdf"
FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")
FONT = FONT_DIR / "DejaVuSans.ttf"
FONT_BOLD = FONT_DIR / "DejaVuSans-Bold.ttf"

PAGE_W, PAGE_H = A4
MARGIN = 38
GREEN = HexColor("#217A52")
INK = HexColor("#171717")
MUTED = HexColor("#5D665F")
LINE = HexColor("#D9DFDB")
SOFT = HexColor("#F2F5F3")

CONTENT = {
    "ru": {
        "name": "Сергей Блашкевич",
        "role": "Product-minded Python / Integration Engineer",
        "location": "Москва · удалённо / гибрид",
        "summary": (
            "10 лет в сложных технических системах: автоматизация, внутренние инструменты, "
            "API-интеграции и техническое сопровождение B2B-продуктов. Соединяю продуктовый "
            "контекст с инженерной реализацией; AI применяю как практическую специализацию."
        ),
        "labels": {
            "summary": "ПРОФИЛЬ", "skills": "КОМПЕТЕНЦИИ", "experience": "ОПЫТ",
            "education": "ОБРАЗОВАНИЕ И ЯЗЫК", "projects": "ПУБЛИЧНЫЕ ПРОЕКТЫ",
        },
        "skills": [
            "Python · REST API · интеграции · автоматизация",
            "Внутренние инструменты · discovery · As-Is / To-Be",
            "Тестирование API и протоколов · документация · CI",
            "LLM / RAG / MCP как прикладные инженерные инструменты",
        ],
        "experience": [
            ("2025 — сейчас", "Lead Presales Engineer · TeamStorm", "Enterprise-продажи и пилоты, As-Is / To-Be, архитектура интеграций, автоматизация, документация; внедрение Harness и автоматизация внутренних процессов."),
            ("2023 — 2025", "Engineering Group Lead · DIGIS", "Координация инженерной группы, внутренние IT-продукты, тестирование API и протоколов, схемы, регламенты и экспертная оценка решений."),
            ("2022 — 2023", "Lead Presales Engineer · DIGIS Pro Audio", "Технические консультации, спецификации, акустические расчёты, концептуальные схемы и поддержка партнёров."),
            ("2016 — 2022", "Technical Director · Show Industry", "Технические райдеры, звук / свет / видео, синхронизация контента, подрядчики, зарубежные туры и технические переговоры."),
        ],
        "education": "Звукорежиссура кино и телевидения, ГИТР · Python Developer, Skillbox · English B2",
        "projects": [
            ("TeamStorm MCP Server", "TypeScript · MIT", "Вклад в существующий open-source проект madebyearth: исправление авторизации / сети в upstream, затем расширение публичной версии, тесты, документация и эксплуатационные ограничения. Исходный автор — madebyearth.", "https://github.com/saktush/teamstorm-mcp-server"),
            ("Exelltech Remote Control", "Python · GPL-3.0", "Код, документация и тесты для программного управления DSP-процессорами Exelltech.", "https://github.com/saktush/Exelltech_remote_control"),
            ("devloop", "Python · MIT", "Token-safe автономный dev-loop: architect → developer → tester → reviewer → lead в изолированном git worktree.", "https://github.com/saktush/devloop"),
        ],
    },
    "en": {
        "name": "Sergey Blashkevich",
        "role": "Product-minded Python / Integration Engineer",
        "location": "Moscow · remote / hybrid",
        "summary": (
            "Working with complex technical systems since 2016 across automation, internal tools, "
            "API integrations, and technical support for B2B products. I connect product context "
            "with engineering delivery and use AI as a practical specialization."
        ),
        "labels": {
            "summary": "PROFILE", "skills": "SKILLS", "experience": "EXPERIENCE",
            "education": "EDUCATION & LANGUAGE", "projects": "SELECTED PUBLIC WORK",
        },
        "skills": [
            "Python · REST APIs · integrations · automation",
            "Internal tools · discovery · As-Is / To-Be analysis",
            "API and protocol testing · documentation · CI",
            "LLM / RAG / MCP as practical engineering tools",
        ],
        "experience": [
            ("2025 — now", "Lead Presales Engineer · TeamStorm", "Enterprise sales and pilots, As-Is / To-Be analysis, integration architecture, automation, and documentation; rolling out Harness and automating internal processes."),
            ("2023 — 2025", "Engineering Group Lead · DIGIS", "Engineering group coordination, internal IT products, API and protocol testing, diagrams, standards, and expert product evaluation."),
            ("2022 — 2023", "Lead Presales Engineer · DIGIS Pro Audio", "Technical consulting, specifications, acoustic calculations, conceptual connection diagrams, and partner support."),
            ("2016 — 2022", "Technical Director · Show Industry", "Technical riders, sound / light / video, content synchronization, vendors, international tours, and technical negotiations."),
        ],
        "education": "Film and TV Sound Engineering, GITR · Python Developer, Skillbox · English B2",
        "projects": [
            ("TeamStorm MCP Server", "TypeScript · MIT", "Contribution to madebyearth’s existing open-source project: upstream auth / network fix, then public-version extensions, tests, documentation, and operational controls. Original author: madebyearth.", "https://github.com/saktush/teamstorm-mcp-server"),
            ("Exelltech Remote Control", "Python · GPL-3.0", "Code, documentation, and tests for programmatic control of Exelltech DSP processors.", "https://github.com/saktush/Exelltech_remote_control"),
            ("devloop", "Python · MIT", "A token-safe autonomous dev loop driving architect → developer → tester → reviewer → lead in an isolated git worktree.", "https://github.com/saktush/devloop"),
        ],
    },
}


def wrap(text, font, size, width):
    words = text.split()
    lines, current = [], ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if current and pdfmetrics.stringWidth(candidate, font, size) > width:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    return lines


def draw_text(pdf, text, x, y, width, size=7.8, leading=10.2, font="DejaVuSans", color=INK, link=None):
    pdf.setFillColor(color)
    pdf.setFont(font, size)
    for line in wrap(text, font, size, width):
        pdf.drawString(x, y, line)
        if link:
            line_width = pdfmetrics.stringWidth(line, font, size)
            pdf.linkURL(link, (x, y - 1, x + line_width, y + size + 1), relative=0)
        y -= leading
    return y


def section_label(pdf, text, x, y, width):
    pdf.setFillColor(GREEN)
    pdf.setFont("DejaVuSans-Bold", 7.2)
    pdf.drawString(x, y, text)
    pdf.setStrokeColor(LINE)
    pdf.line(x, y - 5, x + width, y - 5)
    return y - 15


def draw_page(pdf, lang):
    data = CONTENT[lang]
    pdf.setFillColor(SOFT)
    pdf.rect(0, PAGE_H - 128, PAGE_W, 128, fill=1, stroke=0)
    pdf.setFillColor(GREEN)
    pdf.rect(0, PAGE_H - 128, 8, 128, fill=1, stroke=0)

    y = PAGE_H - 46
    pdf.setFillColor(INK)
    pdf.setFont("DejaVuSans-Bold", 20)
    pdf.drawString(MARGIN, y, data["name"])
    y -= 24
    pdf.setFillColor(GREEN)
    pdf.setFont("DejaVuSans-Bold", 10.5)
    pdf.drawString(MARGIN, y, data["role"])
    y -= 18
    pdf.setFillColor(MUTED)
    pdf.setFont("DejaVuSans", 7.7)
    pdf.drawString(MARGIN, y, data["location"])

    contact_y = PAGE_H - 48
    contact_x = PAGE_W - MARGIN - 188
    contacts = [
        ("sergey.aktush@gmail.com", "mailto:sergey.aktush@gmail.com"),
        ("t.me/aktush", "https://t.me/aktush"),
        ("github.com/saktush", "https://github.com/saktush"),
        ("saktush.github.io", "https://saktush.github.io/"),
    ]
    for label, url in contacts:
        draw_text(pdf, label, contact_x, contact_y, 188, size=7.4, leading=15, color=GREEN, link=url)
        contact_y -= 15

    left_x, left_w = MARGIN, 315
    right_x, right_w = 376, PAGE_W - MARGIN - 376
    y = PAGE_H - 150
    y = section_label(pdf, data["labels"]["summary"], left_x, y, left_w)
    y = draw_text(pdf, data["summary"], left_x, y, left_w, size=8.1, leading=11)
    y -= 10

    y = section_label(pdf, data["labels"]["experience"], left_x, y, left_w)
    for date, role, desc in data["experience"]:
        pdf.setFont("DejaVuSans-Bold", 8)
        pdf.setFillColor(INK)
        pdf.drawString(left_x, y, role)
        pdf.setFont("DejaVuSans-Bold", 6.7)
        pdf.setFillColor(GREEN)
        date_w = pdfmetrics.stringWidth(date, "DejaVuSans-Bold", 6.7)
        pdf.drawRightString(left_x + left_w, y, date)
        y -= 11
        y = draw_text(pdf, desc, left_x, y, left_w, size=7.3, leading=9.3, color=MUTED)
        y -= 8

    ry = PAGE_H - 150
    ry = section_label(pdf, data["labels"]["skills"], right_x, ry, right_w)
    for skill in data["skills"]:
        pdf.setFillColor(GREEN)
        pdf.circle(right_x + 2.5, ry + 2.5, 1.7, fill=1, stroke=0)
        ry = draw_text(pdf, skill, right_x + 10, ry, right_w - 10, size=7.2, leading=9.2)
        ry -= 4
    ry -= 5

    ry = section_label(pdf, data["labels"]["education"], right_x, ry, right_w)
    ry = draw_text(pdf, data["education"], right_x, ry, right_w, size=7.2, leading=9.5)
    ry -= 11

    ry = section_label(pdf, data["labels"]["projects"], right_x, ry, right_w)
    for title, stack, desc, url in data["projects"]:
        pdf.setFillColor(INK)
        pdf.setFont("DejaVuSans-Bold", 7.8)
        pdf.drawString(right_x, ry, title)
        ry -= 10
        pdf.setFillColor(GREEN)
        pdf.setFont("DejaVuSans-Bold", 6.5)
        pdf.drawString(right_x, ry, stack)
        ry -= 10
        ry = draw_text(pdf, desc, right_x, ry, right_w, size=6.9, leading=8.8, color=MUTED)
        ry = draw_text(pdf, url.removeprefix("https://"), right_x, ry - 1, right_w, size=6.4, leading=8, color=GREEN, link=url)
        ry -= 8

    pdf.setStrokeColor(LINE)
    pdf.line(MARGIN, 24, PAGE_W - MARGIN, 24)
    pdf.setFillColor(MUTED)
    pdf.setFont("DejaVuSans", 6.5)
    footer = "Public CV · saktush.github.io" if lang == "en" else "Публичное CV · saktush.github.io"
    pdf.drawString(MARGIN, 13, footer)
    pdf.drawRightString(PAGE_W - MARGIN, 13, "2 / 2" if lang == "en" else "1 / 2")


def main():
    if not FONT.exists() or not FONT_BOLD.exists():
        raise SystemExit("DejaVu Sans fonts are required at /usr/share/fonts/truetype/dejavu")
    pdfmetrics.registerFont(TTFont("DejaVuSans", FONT))
    pdfmetrics.registerFont(TTFont("DejaVuSans-Bold", FONT_BOLD))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    pdf = canvas.Canvas(str(OUTPUT), pagesize=A4, pageCompression=1, invariant=1)
    pdf.setTitle("Sergey Blashkevich — CV (RU / EN)")
    pdf.setAuthor("Sergey Blashkevich")
    pdf.setSubject("Public bilingual curriculum vitae")
    for lang in ("ru", "en"):
        draw_page(pdf, lang)
        pdf.showPage()
    pdf.save()
    print(OUTPUT)


if __name__ == "__main__":
    main()
