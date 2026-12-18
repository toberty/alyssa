"""Build content.js from exact Google Sites / Docs exports."""
from pathlib import Path
import json
import textwrap

ROOT = Path(".")
EXACT = ROOT / "_exact_pull"
EX = ROOT / "assets" / "exemplars"


def paras(*chunks: str):
    out = []
    for chunk in chunks:
        chunk = chunk.lstrip("\ufeff")
        for block in chunk.replace("\r\n", "\n").split("\n"):
            block = block.strip().lstrip("\ufeff")
            if block:
                out.append(block)
    return out


def js_str(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)


def js_arr(items):
    if not items:
        return "[]"
    body = ",\n    ".join(js_str(i) for i in items)
    return "[\n    " + body + ",\n  ]"


intro = paras(
    """Hello, my name is Alyssa Merkley, and I am currently in my first year of the after degree program at Brandon University. I was born and raised in Toronto and just recently made the move to Brandon early September. I have a degree in Psychology BA from York University in Toronto. I never knew what I wanted to be growing up, i never dreamed of being a firefighter, or doctor. I realized early on in my degree that I want to make a difference in childrens lives, I want to be the change, and I want to do good, but I just didn't know how.""",
    """My parents were always sure I was going to be a teacher, I was never too sure. My grandpa was a teacher, my uncle was a professor at Carlton, My other uncle is a principle and my aunt is a teacher. as you can see there are teachers all around me. At the very end of my degree I decided that I wanted to be a teacher, not just to educate the next generation, but to really make every student feel seen, cared about and safe. I didn't grow up with much support and love in my school, and that motivated me to be the change. I have never made a faster life style switch then when I saw that Brandon University was accepting late applicants into their teaching program. I graduated in June of 2026 (this year) and I accepted my spot in the program the same month, packed up my life and moved across Canada. This is the best decision i have ever made, I have only done one practicum thus far, but I feel inspired. I hope to teach grades K-2 in the future, I am so excited to get started!""",
)

philosophy = paras(
    """I grew up in the Greater Toronto Area, going to school in Markham, and completing a Bachelor of Psychology at York University. I've always really enjoyed working with students to give them a supportive environment and a safe place to have fun and learn. During my degree, I also spent my summers in various positions at Camp Green Acres, eventually as an Assistant Manager ensuring that all children were safe, had their diverse needs met, and had fun while participating and a broad range of activities from swimming, to climbing. My time at camp made me realize how much I truly want to be a teacher and how much I want to make a difference in childrens lives. As a Psychology graduate, I have always ben connected to the Student- Centred learning approach and the Humanistic approach. I have always believed that every child learns differently and at their own pace, and by having a positive relationship with the student and creating a safe, welcoming environment, you give those students the opprotunity to learn in their own way.""",
    """During my first practicum, I worked with grades 3-5, giving students a chance to work 1-on-1 with myself as they developed their learning. I spent time with students that had specific needs, many who were learning English as a second language, and I worked incredibly hard to ensure that they felt safe and supported as they worked not only to learn regular subjects, but also faced a language barrier in the process.""",
    """When I work with students I utilize all of my past experiences as both an educator and a student to understand their perspective and take a humanistic and a student centred approach. All students have different needs and history, and it's important to be prepared for a wide variety of learning styles, backgrounds, and external pressures. There is no one-size-fits-all solution, and coming up with a plan for each student is important to give each student the best chance of success.""",
    """Teaching Testimonials!""",
    """Welcome to my evaluation section. As I complete practicums I will be sure to add my evaluations here in the future. as of now, I do not have any.""",
)

classroom = paras(
    """I have always had the believe that a positive classroom environment starts with building strong and lasting relationships with the students and creating a space where every student feels safe, respected, valued, and included. My overall goal as an educator is to create a positive and welcoming space in my classroom where students know they can be themselves, they have a safe place to wonder, grow, and ask questions.""",
    """Having clear expectations, routines and positive reinforcement helps students understand be the student they need to be. I beleive that every student is different and that classroom managennt should be flexible to be individual needs. I want students to feel excited to come to school and to learn.""",
    """Technology can have a positive impact of students learning, however, besides music playing in the backgrind and lesson slides, I would love to have a technology free classroom. This doesn't not stop or limit the education surrounding technology, becase I will be sure to education about the positives and negatives of technology. I beleive in grades K-2 technology isn't as important in the classroom as the older grades.""",
    """I am unsure what my exact classroom procedures will be, as I have only been in a classroom for one practicum. However, I will be sure to add my classroom procedures in here later on.""",
)

lessons_overview = paras(
    """Attached below is my ELA lesson plan on Ocean animals, I made some cross-curricular connection to the science curriculum. As well as my math lesson plan on decimals and money. As of right now i have not made any unit plans, however, I am excited to continue making lesson plans and in the future unit plans.""",
)

technology = paras(
    """Technology can have a positive impact of students learning, however, besides music playing in the backgrind and lesson slides, I would love to have a technology free classroom. This doesn't not stop or limit the education surrounding technology, becase I will be sure to education about the positives and negatives of technology. I beleive in grades K-2 technology isn't as important in the classroom as the older grades.""",
    """Technology provides opprotinities for students to explore new ideas, collaborate with others, and express creativity.""",
    """Throughout this course we were given many tech-integrated tools to use in the classroom, and these are my favourite.""",
    """Kahoot""",
    """Kahoot is an interactive game-based quiz platform that allows teachers to create quizes to test students knowledge in a fun and engaging way. I find this took useful because it makes learning fun and it is perfect review before a test or major assignment.""",
    """Blooket""",
    """Blooket is an educational gaming platform that allows students to test their knowledge through different platforms. I find it useful ecause it encourages participation and make practicing concepts alot more enjoyable.""",
    """SIFT""",
    """SIFT is a framework that teaches students how to evaluate information they find online. this is especially helpful for elementary school students who aren't familiar with what is safe and not safe to do on the internet. I find this concept important because students need to understand that not everyhing they see online is accurate and it is also important to show students how to check what is accurate and what is not.""",
    """Minecraft Education""",
    """I saw alot of Minecraft Education during my practicum. Minecraft education is a learning platform that allows students too explore, create, and problem solve in a virtual environment. It can be incorporated into subjects like math, science, and social studies.""",
)

credentials = paras(
    """I attended a handful of PDs so far over my time at Brandon U""",
    """I additionally participated in a lesson planning PD, as well as, project WET. I do not however have the certificates to prove it.""",
)

# Reflections: keep exact site sequence (prompts + answers)
reflections_txt = (EXACT / "reflections.txt").read_text(encoding="utf-8")
ref_start = reflections_txt.find("ICT 361")
reflections = paras(reflections_txt[ref_start:]) if ref_start >= 0 else []

# Exemplars: full exact text from exports associated with each Sites label/ID
lesson_planning = paras((EX / "Lesson-Planning-Alyssa-Merkley.txt").read_text(encoding="utf-8"))
centre_rotation = paras((EX / "Centre-Rotation.txt").read_text(encoding="utf-8"))
ocean_lesson = paras((EX / "Ocean-animal-lesson-plan.txt").read_text(encoding="utf-8"))
ocean_profile = paras((EX / "Final-Ocean-Animal-Profile.txt").read_text(encoding="utf-8"))

# Resume trail exact
resume = (EX / "Alyssa_Merkley_Resume.txt").read_text(encoding="utf-8")

chapters = [
    {
        "id": "introduction",
        "numeral": "I",
        "word": "One",
        "title": "Introduction",
        "subtitle": "Online Teaching Portfolio",
        "role": "Introduction",
        "year": "2026",
        "medium": "Online Teaching Portfolio",
        "art": "brand",
        "cloth": "#1e3a2f",
        "accent": "#5e8f62",
        "description": intro,
        "tags": ["Brandon University", "K-2", "Psychology"],
        "link": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/introduction",
        "linkLabel": "Open page",
    },
    {
        "id": "philosophy",
        "numeral": "II",
        "word": "Two",
        "title": "Philosophy",
        "subtitle": "My Teaching Philosphy",
        "role": "About Me/ Teaching Philosophy",
        "year": "2026",
        "medium": "Online Teaching Portfolio",
        "art": "editorial",
        "cloth": "#3a2508",
        "accent": "#d9a93a",
        "description": philosophy,
        "tags": ["Student- Centred", "Humanistic", "Practicum"],
        "link": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/about-me-teaching-philosophy",
        "linkLabel": "Open page",
    },
    {
        "id": "classroom",
        "numeral": "III",
        "word": "Three",
        "title": "Classroom",
        "subtitle": "Classroom Management",
        "role": "Classroom Management",
        "year": "2026",
        "medium": "Online Teaching Portfolio",
        "art": "photo",
        "cloth": "#1f3557",
        "accent": "#2f5d8a",
        "description": classroom,
        "tags": ["Relationships", "Routines", "K-2"],
        "link": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/classroom-management",
        "linkLabel": "Open page",
    },
    {
        "id": "lessons",
        "numeral": "IV",
        "word": "Four",
        "title": "Lessons",
        "subtitle": "Lesson Plan Examples",
        "role": "Lesson & Unit Exemplars",
        "year": "2026",
        "medium": "Online Teaching Portfolio",
        "art": "app",
        "cloth": "#3d2812",
        "accent": "#c4783a",
        "description": lessons_overview,
        "tags": ["Ocean animals", "Decimals", "Money"],
        "link": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/lesson-unit-exemplars",
        "linkLabel": "Open page",
    },
    {
        "id": "technology",
        "numeral": "V",
        "word": "Five",
        "title": "Technology",
        "subtitle": "Technology Integration in the Classroom",
        "role": "Technology Integration in the Classroom",
        "year": "2026",
        "medium": "Online Teaching Portfolio",
        "art": "brand",
        "cloth": "#6e2626",
        "accent": "#c45a4a",
        "description": technology,
        "tags": ["Kahoot", "Blooket", "SIFT", "Minecraft Education"],
        "link": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/technology-integration-in-the-classroom",
        "linkLabel": "Open page",
    },
    {
        "id": "credentials",
        "numeral": "VI",
        "word": "Six",
        "title": "Credentials",
        "subtitle": "Professional Development & Credentials",
        "role": "Professional Development & Credentials",
        "year": "2026",
        "medium": "Online Teaching Portfolio",
        "art": "editorial",
        "cloth": "#2a3d2f",
        "accent": "#8fbf8a",
        "description": credentials,
        "tags": ["Brandon U", "Project WET", "Lesson planning PD"],
        "link": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/professional-development-credentials",
        "linkLabel": "Open page",
    },
    {
        "id": "reflections",
        "numeral": "VII",
        "word": "Seven",
        "title": "Reflections",
        "subtitle": "ICT 361 (all sections): Final Course Reflection (10%)",
        "role": "Reflections",
        "year": "2026",
        "medium": "Online Teaching Portfolio",
        "art": "photo",
        "cloth": "#4a2c12",
        "accent": "#d4a574",
        "description": reflections,
        "tags": ["ICT 361", "Triple E", "Media literacy"],
        "link": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/reflections",
        "linkLabel": "Open page",
    },
    {
        "id": "lesson-planning",
        "numeral": "VIII",
        "word": "Eight",
        "title": "Lesson Planning",
        "subtitle": "Lesson Planning- Alyssa Merkley",
        "role": "Embedded document",
        "year": "2026",
        "medium": "Google Doc",
        "art": "brand",
        "cloth": "#243a55",
        "accent": "#7eb0d4",
        "description": lesson_planning,
        "tags": ["ELA", "Ocean animals", "Genre", "Craft"],
        "link": "https://docs.google.com/document/d/1ALNbVJdoA_xlY4kLPcpM2I5uk6ulTp1I5Wd4V0vpSfc/preview",
        "linkLabel": "Open Google Doc",
        "code": "assets/exemplars/Lesson-Planning-Alyssa-Merkley.txt",
        "codeLabel": "Local text",
    },
    {
        "id": "centre-rotation",
        "numeral": "IX",
        "word": "Nine",
        "title": "Centre Rotation",
        "subtitle": "Centre Rotation",
        "role": "Embedded presentation",
        "year": "2026",
        "medium": "Google Slides",
        "art": "app",
        "cloth": "#3f2a4a",
        "accent": "#c9a0dc",
        "description": centre_rotation,
        "tags": ["Centres", "Grade 4", "Decimals and money"],
        "link": "https://docs.google.com/presentation/d/1UGJCBPHsrCN-qgr2g8uFAS8__OV2lxkcYxXR66XQJzw/present",
        "linkLabel": "Open Google Slides",
        "code": "assets/exemplars/Centre-Rotation.txt",
        "codeLabel": "Local text",
    },
    {
        "id": "ocean-lesson",
        "numeral": "X",
        "word": "Ten",
        "title": "Ocean Lesson",
        "subtitle": "Ocean animal lesson plan",
        "role": "Embedded presentation",
        "year": "2026",
        "medium": "Google Slides",
        "art": "photo",
        "cloth": "#1a4050",
        "accent": "#6ec4d4",
        "description": ocean_lesson,
        "tags": ["Ocean animals", "Grade 4", "Research"],
        "link": "https://docs.google.com/presentation/d/19bdyX9opbMEL6K6GztxJn5uP_AE_f3pciY5RCK2sAgw/present",
        "linkLabel": "Open Google Slides",
        "code": "assets/exemplars/Ocean-animal-lesson-plan.txt",
        "codeLabel": "Local text",
    },
    {
        "id": "ocean-profile",
        "numeral": "XI",
        "word": "Eleven",
        "title": "Ocean Profile",
        "subtitle": "Final Ocean Animal Profile",
        "role": "Embedded document",
        "year": "2026",
        "medium": "Google Doc",
        "art": "editorial",
        "cloth": "#503010",
        "accent": "#e0a060",
        "description": ocean_profile,
        "tags": ["Final Ocean Animal Profile", "Lesson plan"],
        "link": "https://docs.google.com/document/d/1NSmw_L171g2DOo9H10wz89JdKa7z-GNrwVTJY0raex4/preview",
        "linkLabel": "Open Google Doc",
        "code": "assets/exemplars/Final-Ocean-Animal-Profile.txt",
        "codeLabel": "Local text",
    },
]

# The Docs and Slides live on the Lessons page of her Google Sites, so they are
# embedded in the Lessons book instead of being separate volumes.
exemplars = chapters[7:]
chapters = chapters[:7]
for ch in chapters:
    if ch["id"] == "lessons":
        ch["embeds"] = [
            {"title": e["title"], "subtitle": e["subtitle"], "link": e["link"]} for e in exemplars
        ]


def emit_chapter(ch):
    lines = ["  {"]
    for key in [
        "id",
        "numeral",
        "word",
        "title",
        "subtitle",
        "role",
        "year",
        "medium",
        "art",
        "cloth",
        "accent",
    ]:
        lines.append(f"    {key}: {js_str(ch[key])},")
    lines.append(f"    description: {js_arr(ch['description'])},")
    lines.append(f"    tags: {js_arr(ch['tags'])},")
    lines.append(f"    link: {js_str(ch['link'])},")
    lines.append(f"    linkLabel: {js_str(ch['linkLabel'])},")
    if ch.get("code"):
        lines.append(f"    code: {js_str(ch['code'])},")
        lines.append(f"    codeLabel: {js_str(ch['codeLabel'])},")
    if ch.get("embeds"):
        lines.append("    embeds: [")
        for e in ch["embeds"]:
            lines.append(
                f"      {{ title: {js_str(e['title'])}, subtitle: {js_str(e['subtitle'])}, link: {js_str(e['link'])} }},"
            )
        lines.append("    ],")
    lines.append("  }")
    return "\n".join(lines)


news = [
    {
        "outlet": "Portfolio",
        "title": "Welcome to my classroom!",
        "year": "2026",
        "href": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/home",
    },
    {
        "outlet": "Document",
        "title": "Lesson Planning- Alyssa Merkley",
        "year": "2026",
        "href": "https://docs.google.com/document/d/1ALNbVJdoA_xlY4kLPcpM2I5uk6ulTp1I5Wd4V0vpSfc/preview",
    },
    {
        "outlet": "Slides",
        "title": "Centre Rotation",
        "year": "2026",
        "href": "https://docs.google.com/presentation/d/1UGJCBPHsrCN-qgr2g8uFAS8__OV2lxkcYxXR66XQJzw/present",
    },
    {
        "outlet": "Slides",
        "title": "Ocean animal lesson plan",
        "year": "2026",
        "href": "https://docs.google.com/presentation/d/19bdyX9opbMEL6K6GztxJn5uP_AE_f3pciY5RCK2sAgw/present",
    },
    {
        "outlet": "Document",
        "title": "Final Ocean Animal Profile",
        "year": "2026",
        "href": "https://docs.google.com/document/d/1NSmw_L171g2DOo9H10wz89JdKa7z-GNrwVTJY0raex4/preview",
    },
    {
        "outlet": "Credentials",
        "title": "I attended a handful of PDs so far over my time at Brandon U",
        "year": "2026",
        "href": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/professional-development-credentials",
    },
    {
        "outlet": "Reflection",
        "title": "ICT 361 (all sections): Final Course Reflection (10%)",
        "year": "2026",
        "href": "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/reflections",
    },
    {
        "outlet": "Résumé",
        "title": "Alyssa_Merkley_Resume.docx",
        "year": "2026",
        "href": "assets/Alyssa_Merkley_Resume_2026.pdf",
    },
    {
        "outlet": "Drive",
        "title": "Alyssa_Merkley_Resume.docx (Google Drive)",
        "year": "2026",
        "href": "https://drive.google.com/file/d/1v54CtvpyBDAPkC-j1BCkc2aSFwGV4ZbQ/view",
    },
]

# Trail = exact resume work blocks
trail = [
    {
        "when": "November 2020 - September 2022",
        "title": "Longo's",
        "role": "Bakery Clerk · Markham, Ontario",
        "body": "Provided customer service and shared product knowledge to support sales. Maintained the bakery display and assisted with customized orders. Collaborated with team members and adhered to health and safety standards. Handled difficult situations professionally.",
    },
    {
        "when": "September 2022 - April 2024",
        "title": "Cineplex",
        "role": "Cast Member · Markham, Ontario",
        "body": "Facilitated seamless ticket sales, enhancing guest satisfaction and operational efficiency. Resolved guest issues promptly, ensuring a positive experience and repeat visits. Managed cash transactions accurately, contributing to financial integrity and accountability.",
    },
    {
        "when": "October 2023 - October 2025",
        "title": "Tree Top Trekking",
        "role": "Guide · Stouffville, Ontario",
        "body": "Ensured customer safety and provided engaging orientations for adventure activities. Led adventure tours, enhancing customer experience and satisfaction. Collaborated with team members to maintain equipment and resolve conflicts efficiently. Promoted company values and brand.",
    },
    {
        "when": "July 2023 - December 2025",
        "title": "Camp Green Acres",
        "role": "Assistant Unit Head · Stouffville, Ontario",
        "body": "Began as a Camp Counsellor and was quickly promoted to Assistant Unit Head. Coordinated unit operations, enhancing camper safety and program success. Led staff training, improving team efficiency and communication. Planned events, fostering a collaborative and engaging camp environment. Resolved conflicts among staff and campers.",
    },
    {
        "when": "November 2024 - August 2026",
        "title": "Moxies",
        "role": "Server · Richmond Hill, Ontario",
        "body": "Began as a Host and was quickly promoted to Server. Greeted customers in a friendly and professional manner to create a positive dining experience. Presented menus, answered questions, and made food and beverage recommendations. Monitored guest satisfaction and responded promptly to requests or concerns. Managed reservations, waitlists, and seating arrangements to maximize efficiency. Followed food safety, sanitation, and health regulations. Managed multiple tables simultaneously in a fast-paced environment.",
    },
]

out = []
out.append("// Alyssa Merkley — exact text from her Online Teaching Portfolio and embedded Docs/Slides.")
out.append("// Generated from Google Sites + Google Docs/Slides exports. Do not paraphrase.")
out.append("")
out.append("export const AUTHOR = {")
out.append(f'  first: "Alyssa",')
out.append(f'  last: "Merkley",')
out.append(f'  name: "Alyssa Merkley",')
out.append(f'  tagline: {js_str("Welcome to my classroom!")},')
out.append(f'  photo: "assets/alyssa-portrait.jpg",')
out.append(
    f'  photoAlt: {js_str("Alyssa Merkley, from her Online Teaching Portfolio Introduction page")},'
)
out.append(f'  email: "alyssa.merkley@gmail.com",')
out.append(f'  phone: "(647) 808-6494",')
out.append(f'  location: "Brandon, Manitoba",')
out.append(f'  resume: "assets/Alyssa_Merkley_Resume_2026.pdf",')
out.append(
    f'  portfolio: "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/home",'
)
out.append(
    f"  shortBio: {js_str('Hello, my name is Alyssa Merkley, and I am currently in my first year of the after degree program at Brandon University. I was born and raised in Toronto and just recently made the move to Brandon early September.')},"
)
out.append(f"  bio: {js_arr(intro)},")
out.append("  blurbs: [")
out.append(
    "    { "
    + f"quote: {js_str('to really make every student feel seen, cared about and safe')}, by: {js_str('Introduction')}"
    + " },"
)
out.append(
    "    { "
    + f"quote: {js_str('There is no one-size-fits-all solution, and coming up with a plan for each student is important to give each student the best chance of success.')}, by: {js_str('My Teaching Philosphy')}"
    + " },"
)
out.append("  ],")
out.append("  socials: [")
out.append('    { label: "Email", href: "mailto:alyssa.merkley@gmail.com" },')
out.append('    { label: "Phone", href: "tel:6478086494" },')
out.append('    { label: "LinkedIn", href: "https://www.linkedin.com/in/alyssa-merkley-154589302/" },')
out.append('    { label: "Résumé", href: "assets/Alyssa_Merkley_Resume_2026.pdf" },')
out.append(
    '    { label: "Teaching portfolio", href: "https://sites.google.com/view/bjsidcuisblihdcvsyldv15262/home" },'
)
out.append("  ],")
out.append(
    f"  skills: {js_arr(['Organization and attention to detail','Teamwork and collaboration','Food safety and sanitation','Communication skills','Multitasking and time management'])},"
)
out.append("  certifications: [")
out.append(
    '    { name: "Smart Choices Responsible Service Certification", when: "August 2026" },'
)
out.append('    { name: "First Aid", when: "June 2025" },')
out.append('    { name: "Smart Serve Certification Ontario", when: "October 2024" },')
out.append("  ],")
out.append("  trail: [")
for t in trail:
    out.append("    {")
    out.append(f"      when: {js_str(t['when'])},")
    out.append(f"      title: {js_str(t['title'])},")
    out.append(f"      role: {js_str(t['role'])},")
    out.append(f"      body: {js_str(t['body'])},")
    out.append("    },")
out.append("  ],")
out.append("  education: [")
out.append(
    '    { school: "Brandon University", detail: "Bachelor of Education (B.Ed.)", when: "September 2026 - Present · Brandon, Manitoba" },'
)
out.append(
    '    { school: "York University", detail: "Bachelor of Arts, Psychology", when: "September 2022 - June 2026 · Toronto, Ontario" },'
)
out.append(
    '    { school: "St. Brother Andre Catholic High School", detail: "High School Diploma", when: "September 2018 - June 2022 · Markham, Ontario" },'
)
out.append("  ],")
out.append("};")
out.append("")
out.append("export const CHAPTERS = [")
out.append(",\n".join(emit_chapter(ch) for ch in chapters))
out.append("];")
out.append("")
out.append("export const NEWS = [")
for n in news:
    out.append("  {")
    out.append(f"    outlet: {js_str(n['outlet'])},")
    out.append(f"    title: {js_str(n['title'])},")
    out.append(f"    year: {js_str(n['year'])},")
    out.append(f"    href: {js_str(n['href'])},")
    out.append("  },")
out.append("];")
out.append("")

Path("content.js").write_text("\n".join(out) + "\n", encoding="utf-8")
print("Wrote content.js with", len(chapters), "chapters")
print("Reflection paras", len(reflections))
print("Lesson planning paras", len(lesson_planning))
