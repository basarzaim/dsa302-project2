from pathlib import Path

from fpdf import FPDF
from PIL import Image


ROOT = Path(__file__).resolve().parent
PART1 = ROOT / "part1"
PART2 = ROOT / "part2"
OUTPUT = ROOT / "DSA302_Project2_Report.pdf"

REPO_URL = "https://github.com/basarzaim/dsa302-project2"
JAPAN_URL = "https://www.kaggle.com/datasets/hideos/japan-immigration-statistics-by-nationality"
WHOOP_URL = "https://www.kaggle.com/datasets/likithagedipudi/whoop-fitness-dataset"

PART1_INITIAL_PROMPT = """Create an interactive dashboard from the attached Japan inbound immigration CSV (1950-2005).
Build a dark-themed single-page dashboard that includes:
- KPI cards for latest total, long-run growth, leading region, and top nationality.
- A line chart showing total immigration and regional totals over time.
- A regional composition chart across years.
- A ranked chart of top nationalities for a selected year.
- A second historical view that helps compare leading nationalities over time.
Add a year slider and a region filter. Keep the visual style modern and presentation-ready."""

PART1_REVISED_PROMPT = """Revise the Japan inbound immigration dashboard using Gestalt and Bertin principles.
Improve the visual hierarchy and reduce clutter:
- Make the main story start with total inbound growth.
- Use one consistent color palette for regions across all charts.
- Use horizontal ranking bars so long nationality labels stay readable.
- Group related views by proximity and use whitespace to separate sections.
- Reduce non-data ink, simplify gridlines, and keep annotations concise.
- Preserve the year slider and region filter, and keep the dashboard suitable for screenshots in a report."""

PART1_GOOD = [
    "Proximity and similarity already worked reasonably well because KPI cards, controls, and charts were visibly grouped into separate blocks.",
    "The time-series view used position effectively, making long-run growth in inbound immigration easy to detect.",
    "The year slider and region filter added interaction without losing the full historical context of the dataset.",
]

PART1_IMPROVE = [
    "Figure-ground and hierarchy were weaker in version 1 because the dark theme and multiple saturated elements competed for attention.",
    "Color and orientation could be improved because rotated bar labels slowed reading and the heatmap was less immediate in a static report view.",
    "The dashboard needed a clearer story order so users could move from overview to drill-down more naturally.",
]

PART1_BETTER = [
    "Version 2 gave the total trend clear visual priority, which strengthened Gestalt hierarchy.",
    "Region colors became more consistent across charts, improving Bertin color semantics and lowering comparison effort.",
    "Horizontal ranking bars made long nationality labels readable and improved comparison accuracy.",
    "Whitespace and grouping made the revised layout easier to scan both interactively and in screenshot form.",
]

PART2_DATASET_FACTS = [
    "The Whoop dataset contains 100,000 daily records from 286 users.",
    "Gender coverage is fairly balanced: 55.7% male and 44.3% female.",
    "Fitness levels span Beginner, Intermediate, Advanced, and Elite, with Intermediate the largest segment.",
    "The average daily profile in this dataset is 65.1 recovery score, 7.3 sleep hours, 9.9 day strain, 73.2 HRV, and 57.6 resting heart rate.",
    "54.0% of rows include a completed workout, while 46.0% are rest days.",
]

PART2_USEFUL_ATTRIBUTES = [
    "Recovery and readiness: `recovery_score`, `hrv`, `resting_heart_rate`, `hrv_baseline`, `rhr_baseline`, `respiratory_rate`, and `skin_temp_deviation` are useful because they summarize whether the user is ready to train or may need recovery.",
    "Sleep quality: `sleep_hours`, `sleep_efficiency`, `sleep_performance`, `light_sleep_hours`, `rem_sleep_hours`, `deep_sleep_hours`, `wake_ups`, and `time_to_fall_asleep_min` are useful because mobile users care about both total sleep and how restorative it was.",
    "Training load: `day_strain`, `workout_completed`, `activity_type`, `activity_duration_min`, `activity_strain`, `avg_heart_rate`, `max_heart_rate`, `activity_calories`, and heart-rate zone minutes are useful because they describe workload, intensity, and exercise type.",
    "Personalization and context: `age`, `gender`, `fitness_level`, `primary_sport`, `day_of_week`, and `workout_time_of_day` are useful because they support personalization, cohort comparison, and better recommendations.",
    "The strongest relationship in this dataset is between `activity_duration_min` and `activity_strain` (r = 0.761), while recovery relates more clearly to HRV (+0.188) and resting heart rate (-0.176) than to sleep duration alone. That makes cardio recovery signals especially valuable for the app design.",
]

PART2_SKETCH_RATIONALE = [
    "Concept 1, Recovery Coach, prioritizes daily readiness. It uses strong hierarchy, a limited color vocabulary, and grouped recommendation blocks so the user can decide how hard to train in a few seconds.",
    "Concept 2, Workout Focus, prioritizes training behavior. It uses bar length and ordered layout for activity mix and heart-rate zones, which fits Bertin's principle that position and length support comparison better than decoration.",
    "Concept 3, Sleep & Biometrics, prioritizes overnight recovery. It combines a stage breakdown with HRV and resting heart rate trends, using proximity and similarity to keep sleep and cardio signals connected.",
]

PART2_IMPLEMENT_SUMMARY = [
    "I implemented Concept 1 in D3.js as a personalized mobile dashboard.",
    "The dashboard simulates a real app by letting the viewer switch among representative users from the dataset.",
    "It includes daily readiness cards, a 21-day recovery trend, a 7-night sleep-stage chart, and a 30-day activity ranking.",
    "This concept was the best choice for implementation because it aligns with the highest-value mobile use case: quick daily decision support.",
]


class ReportPDF(FPDF):
    def header(self):
        if self.page_no() == 1:
            return
        self.set_font("Helvetica", "B", 10)
        self.set_text_color(51, 65, 85)
        self.cell(0, 8, "DSA302 Project 2 Report", new_x="LMARGIN", new_y="NEXT")
        self.ln(2)

    def footer(self):
        self.set_y(-12)
        self.set_font("Helvetica", "", 9)
        self.set_text_color(100, 116, 139)
        self.cell(0, 8, f"Page {self.page_no()}", align="C")


def add_title(pdf, text):
    pdf.set_font("Helvetica", "B", 22)
    pdf.set_text_color(15, 23, 42)
    pdf.multi_cell(0, 11, text)
    pdf.ln(2)


def add_heading(pdf, text):
    pdf.set_font("Helvetica", "B", 15)
    pdf.set_text_color(15, 23, 42)
    pdf.multi_cell(0, 8, text)
    pdf.ln(1)


def add_paragraph(pdf, text):
    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(30, 41, 59)
    pdf.multi_cell(0, 6.5, text)
    pdf.ln(1)


def add_bullets(pdf, items):
    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(30, 41, 59)
    for item in items:
        pdf.multi_cell(0, 6.5, f"- {item}")
        pdf.ln(0.4)
    pdf.ln(1)


def add_prompt_block(pdf, text):
    pdf.set_fill_color(241, 245, 249)
    pdf.set_draw_color(203, 213, 225)
    pdf.set_font("Courier", "", 10)
    pdf.set_text_color(15, 23, 42)
    pdf.multi_cell(0, 5.5, text, border=1, fill=True)
    pdf.ln(2)


def add_link(pdf, label, url):
    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(15, 23, 42)
    pdf.write(6.5, f"{label}: ")
    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(37, 99, 235)
    pdf.write(6.5, url, link=url)
    pdf.ln(9)


def add_image_page(pdf, title, caption, image_path, width=180, x=None):
    pdf.add_page()
    add_heading(pdf, title)
    add_paragraph(pdf, caption)

    image_y = pdf.get_y() + 2
    max_h = pdf.h - pdf.b_margin - image_y

    with Image.open(image_path) as img:
        img_w, img_h = img.size

    aspect = img_h / img_w
    final_w = width
    final_h = final_w * aspect

    if final_h > max_h:
        final_h = max_h
        final_w = final_h / aspect

    if x is None:
        image_x = (pdf.w - final_w) / 2
    else:
        image_x = x

    pdf.image(str(image_path), x=image_x, y=image_y, w=final_w, h=final_h)


def build_pdf():
    pdf = ReportPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    add_title(pdf, "DSA302 Project 2 Report")
    add_paragraph(
        pdf,
        "This single report covers both assignment parts: a Japan inbound immigration dashboard "
        "critique-and-redesign workflow, and a Whoop mobile-dashboard analysis with sketches and "
        "a D3.js implementation.",
    )
    add_link(pdf, "Code repository", REPO_URL)
    add_link(pdf, "Part 1 dataset", JAPAN_URL)
    add_link(pdf, "Part 2 dataset", WHOOP_URL)

    pdf.add_page()
    add_heading(pdf, "Part 1A. Initial dashboard prompt")
    add_prompt_block(pdf, PART1_INITIAL_PROMPT)
    add_paragraph(
        pdf,
        "The first version was intentionally broad: it combined summary KPIs, multiple chart types, "
        "and interactive controls so the dashboard could expose total, regional, and nationality-level patterns.",
    )
    add_image_page(
        pdf,
        "Part 1 Snapshot A. Initial dashboard",
        "The first dashboard is functional and information-rich, but it still leaves room for stronger visual hierarchy.",
        PART1 / "assets" / "dashboard_v1.png",
    )

    pdf.add_page()
    add_heading(pdf, "Part 1B. Gestalt and Bertin evaluation")
    add_paragraph(pdf, "What is already good:")
    add_bullets(pdf, PART1_GOOD)
    add_paragraph(pdf, "What can be improved:")
    add_bullets(pdf, PART1_IMPROVE)
    add_heading(pdf, "Part 1C. Revised prompt")
    add_prompt_block(pdf, PART1_REVISED_PROMPT)

    add_image_page(
        pdf,
        "Part 1 Snapshot B. Revised dashboard",
        "The redesigned version foregrounds the total trend, simplifies the composition and ranking views, and keeps a calmer visual style.",
        PART1 / "assets" / "dashboard_v2_overview.png",
    )
    add_image_page(
        pdf,
        "Part 1 Snapshot C. Revised filtered view",
        "A second screenshot shows that the improved structure remains stable and readable under interaction.",
        PART1 / "assets" / "dashboard_v2_asia_2005.png",
    )

    pdf.add_page()
    add_heading(pdf, "Part 1. What is better now?")
    add_bullets(pdf, PART1_BETTER)

    pdf.add_page()
    add_heading(pdf, "Part 2A. Whoop dataset analysis for a mobile app")
    add_paragraph(
        pdf,
        "The Whoop dataset is well suited for a mobile wellness app because it combines recovery, sleep, "
        "cardio, activity, and contextual features at the daily level. That supports both morning readiness "
        "screens and longitudinal behavior views.",
    )
    add_paragraph(pdf, "Key dataset facts:")
    add_bullets(pdf, PART2_DATASET_FACTS)
    add_paragraph(pdf, "Which attributes are useful and why:")
    add_bullets(pdf, PART2_USEFUL_ATTRIBUTES)

    add_image_page(
        pdf,
        "Part 2B. Three mobile dashboard sketches",
        "The three concepts separate different user questions instead of overloading one mobile screen. Each sketch follows Gestalt grouping and uses comparison-friendly visual encodings.",
        PART2 / "assets" / "sketches_overview.png",
    )

    pdf.add_page()
    add_heading(pdf, "Part 2B. Sketch rationale")
    add_bullets(pdf, PART2_SKETCH_RATIONALE)
    add_paragraph(
        pdf,
        "Together, the sketches cover the three strongest mobile use cases in the data: readiness, training behavior, and sleep-based recovery.",
    )
    add_heading(pdf, "Part 2C. D3.js implementation choice")
    add_bullets(pdf, PART2_IMPLEMENT_SUMMARY)

    add_image_page(
        pdf,
        "Part 2 Snapshot A. D3 dashboard default user",
        "This is the implemented Recovery Coach concept in D3.js. It highlights daily readiness, recent recovery, sleep stages, and activity mix for one selected user.",
        PART2 / "assets" / "dashboard_default.png",
        width=105,
    )

    add_image_page(
        pdf,
        "Part 2 Snapshot B. D3 dashboard alternate user",
        "A second screenshot shows the same mobile structure with a different user profile and a different activity pattern, demonstrating reusable interaction rather than a static mockup.",
        PART2 / "assets" / "dashboard_alt_user.png",
        width=105,
    )

    pdf.add_page()
    add_heading(pdf, "Conclusion")
    add_paragraph(
        pdf,
        "Across both parts, the project moves from raw CSV data to dashboard design, critique, redesign, and implementation. "
        "Part 1 demonstrates how visual principles improve an AI-generated dashboard. Part 2 extends the same design logic "
        "to a mobile health context, ending with a working D3.js prototype grounded in the actual Whoop dataset.",
    )

    pdf.output(str(OUTPUT))


if __name__ == "__main__":
    build_pdf()
