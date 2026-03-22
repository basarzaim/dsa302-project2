from pathlib import Path

from fpdf import FPDF


ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
OUTPUT = ROOT / "Japan_Immigration_Dashboard_Report.pdf"
REPO_URL = "https://github.com/basarzaim/dsa302-project2"
DATASET_URL = "https://www.kaggle.com/datasets/hideos/japan-immigration-statistics-by-nationality"

INITIAL_PROMPT = """Create an interactive dashboard from the attached Japan inbound immigration CSV (1950-2005).
Build a dark-themed single-page dashboard that includes:
- KPI cards for latest total, long-run growth, leading region, and top nationality.
- A line chart showing total immigration and regional totals over time.
- A regional composition chart across years.
- A ranked chart of top nationalities for a selected year.
- A second historical view that helps compare leading nationalities over time.
Add a year slider and a region filter. Keep the visual style modern and presentation-ready."""

REVISED_PROMPT = """Revise the Japan inbound immigration dashboard using Gestalt and Bertin principles.
Improve the visual hierarchy and reduce clutter:
- Make the main story start with total inbound growth.
- Use one consistent color palette for regions across all charts.
- Use horizontal ranking bars so long nationality labels stay readable.
- Group related views by proximity and use whitespace to separate sections.
- Reduce non-data ink, simplify gridlines, and keep annotations concise.
- Preserve the year slider and region filter, and keep the dashboard suitable for screenshots in a report."""

GOOD_POINTS = [
    "Gestalt proximity is partially respected because KPI cards, controls, and charts are grouped into separate blocks, which makes the first version understandable at a glance.",
    "Gestalt similarity works reasonably well in the first version because the cards share a common style, and repeated panel shapes signal that all charts belong to the same dashboard.",
    "Bertin position is used effectively in the line chart because horizontal placement supports time-series reading, and the strong upward slope makes the long-run growth trend easy to notice.",
    "The year slider and region filter support interaction without hiding the broader historical context, so the dashboard still communicates the full dataset while allowing focused inspection.",
]

IMPROVE_POINTS = [
    "Gestalt figure-ground can be improved because the dark background, bright accents, and several equally strong panels compete for attention. The eye does not get a clear first focal point.",
    "Gestalt hierarchy is weak in version 1 because the dashboard gives similar visual weight to every chart. The user has to decide alone which view matters most.",
    "Bertin color is not used optimally in version 1 because region colors are vivid but not semantically stable enough across every comparison task, and too many saturated hues raise cognitive load.",
    "Bertin size and orientation create friction in the selected-year bar chart because long labels are rotated diagonally, which slows reading and makes exact comparison harder.",
    "The heatmap is analytically useful, but it is less immediately readable for a report snapshot than a cleaner line-based comparison. This limits preattentive pattern recognition.",
]

BETTER_NOW = [
    "The revised version improves Gestalt hierarchy by making the total immigration trend the dominant entry point, so the narrative starts from the main message before moving to detail.",
    "The revised layout uses proximity and common region more clearly: overview views sit together, the ranking view sits beside the regional share chart, and the final trend panel acts as a focused drill-down.",
    "Bertin color is improved because the same region palette is reused consistently, which makes cross-chart comparisons easier and lowers memory load.",
    "Bertin position and orientation are improved through horizontal bars for nationalities, which makes long country names legible and preserves descending order.",
    "The final design uses less non-data ink and more whitespace, so the dashboard is easier to scan both interactively and in a static PDF snapshot.",
]


class ReportPDF(FPDF):
    def header(self):
      if self.page_no() == 1:
        return
      self.set_font("Helvetica", "B", 10)
      self.set_text_color(51, 65, 85)
      self.cell(0, 8, "Japan Inbound Immigration Dashboard Report", new_x="LMARGIN", new_y="NEXT")
      self.ln(2)

    def footer(self):
      self.set_y(-12)
      self.set_font("Helvetica", "", 9)
      self.set_text_color(100, 116, 139)
      self.cell(0, 8, f"Page {self.page_no()}", align="C")


def add_title(pdf: ReportPDF, text: str):
    pdf.set_font("Helvetica", "B", 22)
    pdf.set_text_color(15, 23, 42)
    pdf.multi_cell(0, 11, text)
    pdf.ln(2)


def add_heading(pdf: ReportPDF, text: str):
    pdf.set_font("Helvetica", "B", 15)
    pdf.set_text_color(15, 23, 42)
    pdf.multi_cell(0, 8, text)
    pdf.ln(1)


def add_paragraph(pdf: ReportPDF, text: str):
    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(30, 41, 59)
    pdf.multi_cell(0, 6.5, text)
    pdf.ln(1)


def add_bullets(pdf: ReportPDF, items: list[str]):
    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(30, 41, 59)
    for item in items:
        pdf.multi_cell(0, 6.5, f"- {item}")
        pdf.ln(0.4)
    pdf.ln(1)


def add_prompt_block(pdf: ReportPDF, text: str):
    pdf.set_fill_color(241, 245, 249)
    pdf.set_draw_color(203, 213, 225)
    pdf.set_font("Courier", "", 10)
    pdf.set_text_color(15, 23, 42)
    pdf.multi_cell(0, 5.6, text, border=1, fill=True)
    pdf.ln(2)


def add_link_line(pdf: ReportPDF, label: str, url: str):
    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(15, 23, 42)
    pdf.write(6.5, f"{label}: ")
    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(37, 99, 235)
    pdf.write(6.5, url, link=url)
    pdf.ln(9)


def add_image_page(pdf: ReportPDF, title: str, caption: str, image_path: Path):
    pdf.add_page()
    add_heading(pdf, title)
    add_paragraph(pdf, caption)
    pdf.image(str(image_path), x=15, y=38, w=180)


def build_pdf():
    pdf = ReportPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    add_title(pdf, "Part 1 Report: Japan Inbound Immigration Dashboard")
    add_paragraph(
        pdf,
        "This report documents an AI-assisted dashboard workflow for the Japan inbound "
        "immigration dataset. It includes the initial prompt, a first dashboard snapshot, "
        "a critique using Gestalt and Bertin principles, a revised prompt, and snapshots of "
        "the improved interface.",
    )
    add_link_line(pdf, "Dataset", DATASET_URL)
    add_link_line(pdf, "Code repository", REPO_URL)

    add_heading(pdf, "Part 1A. Initial prompt")
    add_prompt_block(pdf, INITIAL_PROMPT)
    add_paragraph(
        pdf,
        "The first dashboard focused on coverage and functionality: multiple views, interactive "
        "controls, and a broad summary of total, regional, and nationality-level patterns.",
    )

    add_image_page(
        pdf,
        "Snapshot A: Initial dashboard",
        "Version 1 emphasizes information density and exploratory breadth. It is functional, "
        "but some visual choices reduce clarity in a static report view.",
        ASSETS / "dashboard_v1.png",
    )

    pdf.add_page()
    add_heading(pdf, "Part 1B. Gestalt and Bertin analysis")
    add_paragraph(pdf, "What is already good:")
    add_bullets(pdf, GOOD_POINTS)
    add_paragraph(pdf, "What can be improved:")
    add_bullets(pdf, IMPROVE_POINTS)

    add_heading(pdf, "Part 1C. Revised prompt")
    add_prompt_block(pdf, REVISED_PROMPT)
    add_paragraph(
        pdf,
        "The revised prompt shifted the goal from feature coverage to communication quality. "
        "It prioritized hierarchy, consistent encodings, easier label reading, and a clearer "
        "story flow from overview to drill-down.",
    )

    add_image_page(
        pdf,
        "Snapshot B: Revised dashboard overview",
        "Version 2 makes the total immigration trend the primary entry point, places related "
        "views closer together, and uses a calmer, more consistent visual language.",
        ASSETS / "dashboard_v2_overview.png",
    )

    add_image_page(
        pdf,
        "Snapshot C: Revised dashboard with Asia focus in 2005",
        "This view shows how the regional filter and year control support focused inspection "
        "while keeping the full narrative structure intact.",
        ASSETS / "dashboard_v2_asia_2005.png",
    )

    add_image_page(
        pdf,
        "Snapshot D: Revised dashboard with Europe focus in 1990",
        "A second revised snapshot demonstrates that the interaction design remains stable and "
        "readable even when the selected year and region change.",
        ASSETS / "dashboard_v2_europe_1990.png",
    )

    pdf.add_page()
    add_heading(pdf, "What is better now?")
    add_bullets(pdf, BETTER_NOW)
    add_paragraph(
        pdf,
        "Overall, the revised dashboard communicates the same dataset more effectively. The "
        "improvements are not only aesthetic; they directly support faster interpretation and "
        "more reliable comparison, especially in a report context where screenshots matter.",
    )

    pdf.output(str(OUTPUT))


if __name__ == "__main__":
    build_pdf()
