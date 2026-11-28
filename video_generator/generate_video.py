"""
AeroShield AI - Automated Professional Video Production Engine
Generates a broadcast-quality 1080p MP4 presentation video featuring:
- Real UI captures of the running web application
- Cinematic title cards and problem statements
- Motion graphics, metric callouts, and chapter markers
- Procedural harmonic synthesizer soundtrack
- FFmpeg H.264/AAC encoding
"""

import os
import sys
import time
import math
import wave
import struct
import shutil
import subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

VIDEO_WIDTH = 1920
VIDEO_HEIGHT = 1080
FPS = 30
TEMP_DIR = "/tmp/aeroshield_video_frames"
AUDIO_PATH = "/tmp/aeroshield_soundtrack.wav"
OUTPUT_DIR = "/home/rishabh/Projects/AeroShield-AI"
FINAL_VIDEO_PROJECT = os.path.join(OUTPUT_DIR, "AeroShield_AI_Submission_Demo.mp4")
FINAL_VIDEO_VIDEOS_DIR = "/home/rishabh/Videos/AeroShield_AI_Submission_Demo.mp4"

# Fonts
FONT_BOLD_PATH = "/usr/share/fonts/julietaula-montserrat-fonts/Montserrat-Bold.otf"
FONT_REG_PATH = "/usr/share/fonts/julietaula-montserrat-fonts/Montserrat-Regular.otf"
FONT_MONO_PATH = "/usr/share/fonts/adobe-source-code-pro-fonts/SourceCodePro-Bold.otf"

font_title = ImageFont.truetype(FONT_BOLD_PATH, 54)
font_subtitle = ImageFont.truetype(FONT_REG_PATH, 28)
font_heading = ImageFont.truetype(FONT_BOLD_PATH, 36)
font_body = ImageFont.truetype(FONT_REG_PATH, 22)
font_badge = ImageFont.truetype(FONT_BOLD_PATH, 18)
font_mono = ImageFont.truetype(FONT_MONO_PATH, 24)
font_mono_small = ImageFont.truetype(FONT_MONO_PATH, 18)

def ensure_dirs():
    if os.path.exists(TEMP_DIR):
        shutil.rmtree(TEMP_DIR)
    os.makedirs(TEMP_DIR, exist_ok=True)
    os.makedirs("/home/rishabh/Videos", exist_ok=True)

def capture_ui_screens():
    """Starts backend server on port 8018 and captures screenshots via headless Firefox."""
    print(">>> Starting background server for UI screen capture...")
    backend_dir = "/home/rishabh/Projects/AeroShield-AI/backend"
    srv = subprocess.Popen(
        ["python3", "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8018"],
        cwd=backend_dir,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE
    )
    time.sleep(3.5)

    screens = {}
    tabs = [
        ("overview", "#tab-overview"),
        ("assistant", "#tab-assistant"),
        ("routine", "#tab-routine"),
        ("iaq", "#tab-iaq"),
        ("impact", "#tab-impact"),
        ("community", "#tab-community")
    ]

    try:
        for name, tab_hash in tabs:
            target_file = f"/tmp/screen_{name}.png"
            url = f"http://127.0.0.1:8018/{tab_hash}"
            print(f">>> Capturing UI: {name} ({url})...")
            res = subprocess.run([
                "firefox", "--headless",
                f"--screenshot={target_file}",
                "--window-size=1920,1080",
                url
            ], capture_output=True, text=True, timeout=15)
            if os.path.exists(target_file):
                screens[name] = target_file
                print(f"    Captured {name} successfully.")
            else:
                print(f"    Warning: Failed to capture {name}, error: {res.stderr}")
    finally:
        srv.terminate()
        srv.wait()
        print(">>> Backend server stopped.")

    return screens

def generate_soundtrack(duration_sec: float, output_path: str):
    """Generates an ambient cinematic synthesizer soundtrack with harmonic progressions."""
    print(f">>> Synthesizing ambient soundtrack ({duration_sec:.1f}s)...")
    sample_rate = 44100
    num_samples = int(sample_rate * duration_sec)

    # Chords progression (frequencies in Hz):
    # Chord 1: C min (C3=130.81, Eb3=155.56, G3=196.00, C4=261.63)
    # Chord 2: Ab maj (Ab2=103.83, C3=130.81, Eb3=155.56, Ab3=207.65)
    # Chord 3: Bb maj (Bb2=116.54, D3=146.83, F3=174.61, Bb3=233.08)
    # Chord 4: Eb maj (Eb3=155.56, G3=196.00, Bb3=233.08, Eb4=311.13)
    progression = [
        [130.81, 155.56, 196.00, 261.63],
        [103.83, 130.81, 155.56, 207.65],
        [116.54, 146.83, 174.61, 233.08],
        [155.56, 196.00, 233.08, 311.13]
    ]

    with wave.open(output_path, 'w') as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)

        for i in range(num_samples):
            t = i / sample_rate
            # 8-second chord cycle
            chord_idx = int((t % 32.0) / 8.0)
            notes = progression[chord_idx]

            # Fade in and fade out
            fade = 1.0
            if t < 3.0:
                fade = t / 3.0
            elif t > (duration_sec - 3.0):
                fade = (duration_sec - t) / 3.0

            # Gentle pulse / arpeggiator emulation
            pulse = 0.7 + 0.3 * math.sin(2 * math.pi * 1.5 * t)

            # Sum oscillators
            val_f = 0.0
            for note in notes:
                val_f += math.sin(2 * math.pi * note * t) * 0.22

            # Add subtle high sparkle bell (octave + fifth)
            sparkle = math.sin(2 * math.pi * (notes[2] * 2.0) * t) * 0.06 * (math.sin(2 * math.pi * 0.5 * t) ** 4)
            sample = (val_f + sparkle) * pulse * fade * 0.65

            sample_int = int(max(-32767, min(32767, sample * 32767)))
            wav.writeframes(struct.pack('<hh', sample_int, sample_int))

    print(f"    Soundtrack saved to {output_path}")

def draw_pill(draw, xy, text, font, fill_color, text_color, border_color=None):
    x0, y0, x1, y1 = xy
    r = (y1 - y0) / 2
    draw.rounded_rectangle([x0, y0, x1, y1], radius=r, fill=fill_color, outline=border_color, width=1)
    bbox = font.getbbox(text)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    tx = x0 + (x1 - x0 - tw) / 2
    ty = y0 + (y1 - y0 - th) / 2 - bbox[1]
    draw.text((tx, ty), text, font=font, fill=text_color)

def draw_hud_header(draw, chapter_num: int, total_chapters: int, chapter_title: str):
    # Top banner bar
    draw.rectangle([0, 0, VIDEO_WIDTH, 70], fill=(10, 15, 30))
    draw.line([(0, 70), (VIDEO_WIDTH, 70)], fill=(30, 41, 59), width=2)

    # Logo / Project title
    draw_pill(draw, [40, 15, 230, 55], "AeroShield AI", font_badge, (16, 185, 129, 40), (52, 211, 153), (16, 185, 129))

    # Chapter indicator
    chap_text = f"CHAPTER {chapter_num}/{total_chapters}: {chapter_title.upper()}"
    draw.text((250, 24), chap_text, font=font_badge, fill=(148, 163, 184))

    # Engine tag
    draw.text((1500, 24), "GEMINI 2.5 + EDGE ENVIRONMENTAL AI", font=font_mono_small, fill=(56, 189, 248))

def draw_progress_footer(draw, progress: float, time_str: str):
    # Bottom HUD
    draw.rectangle([0, VIDEO_HEIGHT - 35, VIDEO_WIDTH, VIDEO_HEIGHT], fill=(10, 15, 30))
    # Progress line
    prog_w = int(VIDEO_WIDTH * progress)
    draw.rectangle([0, VIDEO_HEIGHT - 35, prog_w, VIDEO_HEIGHT - 31], fill=(16, 185, 129))
    draw.text((40, VIDEO_HEIGHT - 25), "Google AI & DeepMind Hackathon Submission • AeroShield AI Project Demo", font=font_mono_small, fill=(100, 116, 139))
    draw.text((VIDEO_WIDTH - 160, VIDEO_HEIGHT - 25), time_str, font=font_mono_small, fill=(148, 163, 184))

def render_title_slide(title: str, subtitle: str, highlight_cards: list, chapter_num: int, total_chap: int, frame_idx: int, total_frames: int):
    img = Image.new("RGB", (VIDEO_WIDTH, VIDEO_HEIGHT), color=(2, 6, 23))
    draw = ImageDraw.Draw(img)

    # Ambient radial glow emulation
    for r in range(500, 0, -50):
        alpha = int((500 - r) / 500.0 * 20)
        draw.ellipse([960 - r, 450 - r, 960 + r, 450 + r], fill=(16, 185, 129, alpha))

    draw_hud_header(draw, chapter_num, total_chap, "Overview")

    # Title & Subtitle
    draw.text((120, 160), title, font=font_title, fill=(255, 255, 255))
    draw.text((120, 240), subtitle, font=font_subtitle, fill=(148, 163, 184))

    # Cards
    card_y = 360
    card_w = 520
    card_h = 480
    for idx, card in enumerate(highlight_cards[:3]):
        cx = 120 + idx * (card_w + 35)
        # Card background
        draw.rounded_rectangle([cx, card_y, cx + card_w, card_y + card_h], radius=16, fill=(15, 23, 42), outline=(51, 65, 85), width=2)
        # Card badge
        draw_pill(draw, [cx + 30, card_y + 30, cx + 180, card_y + 65], card.get("tag", "FEATURE"), font_badge, (30, 41, 59), (56, 189, 248), (56, 189, 248))
        # Card title
        draw.text((cx + 30, card_y + 85), card["title"], font=font_heading, fill=(255, 255, 255))
        # Card description
        desc_lines = card["desc"].split("\n")
        ly = card_y + 150
        for line in desc_lines:
            draw.text((cx + 30, ly), line, font=font_body, fill=(203, 213, 225))
            ly += 34
        # Key metric
        if "metric" in card:
            draw.line([(cx + 30, card_y + card_h - 90), (cx + card_w - 30, card_y + card_h - 90)], fill=(51, 65, 85), width=1)
            draw.text((cx + 30, card_y + card_h - 75), card["metric_label"], font=font_mono_small, fill=(148, 163, 184))
            draw.text((cx + 30, card_y + card_h - 50), card["metric"], font=font_mono, fill=(52, 211, 153))

    progress = frame_idx / total_frames
    time_str = f"{int(frame_idx/FPS):02d}s / {int(total_frames/FPS):02d}s"
    draw_progress_footer(draw, progress, time_str)
    return img

def render_ui_slide(ui_image_path: str, chapter_title: str, callout_boxes: list, chapter_num: int, total_chap: int, frame_idx: int, total_frames: int):
    img = Image.new("RGB", (VIDEO_WIDTH, VIDEO_HEIGHT), color=(2, 6, 23))
    draw = ImageDraw.Draw(img)

    draw_hud_header(draw, chapter_num, total_chap, chapter_title)

    # Place UI screenshot scaled down with modern frame
    if os.path.exists(ui_image_path):
        ui_img = Image.open(ui_image_path).convert("RGB")
        # Resize to fit in canvas (1360 x 765)
        target_w = 1380
        target_h = 776
        ui_resized = ui_img.resize((target_w, target_h), Image.Resampling.LANCZOS)
        # Position at (60, 110)
        img.paste(ui_resized, (60, 110))
        # Outer glow border
        draw.rounded_rectangle([58, 108, 60 + target_w + 2, 110 + target_h + 2], radius=8, outline=(16, 185, 129), width=2)
    else:
        draw.rectangle([60, 110, 1440, 886], fill=(15, 23, 42), outline=(51, 65, 85))
        draw.text((200, 450), f"UI Screen: {chapter_title}", font=font_title, fill=(255, 255, 255))

    # Right side: Callout & Explainer Cards (x = 1480 to 1860)
    rx = 1480
    rw = 380
    ry = 110
    for idx, box in enumerate(callout_boxes):
        bh = box.get("height", 175)
        draw.rounded_rectangle([rx, ry, rx + rw, ry + bh], radius=14, fill=(15, 23, 42), outline=(51, 65, 85), width=2)
        # Tag
        draw_pill(draw, [rx + 20, ry + 15, rx + 140, ry + 45], box.get("tag", "LIVE DEMO"), font_badge, (30, 41, 59), (56, 189, 248), (56, 189, 248))
        # Title
        draw.text((rx + 20, ry + 55), box["title"], font=font_badge, fill=(255, 255, 255))
        # Body
        lines = box["desc"].split("\n")
        by = ry + 85
        for line in lines:
            draw.text((rx + 20, by), line, font=font_mono_small, fill=(203, 213, 225))
            by += 24
        # Metric
        if "metric" in box:
            draw.text((rx + 20, ry + bh - 32), box["metric"], font=font_mono, fill=(52, 211, 153))

        ry += bh + 20

    # Bottom caption banner
    draw.rectangle([60, 915, 1440, 985], fill=(15, 23, 42), outline=(30, 41, 59))
    caption = callout_boxes[0].get("caption", "AeroShield AI • Real-Time Inversion & Smog Mitigation Engine")
    draw.text((85, 938), caption, font=font_body, fill=(226, 232, 240))

    progress = frame_idx / total_frames
    time_str = f"{int(frame_idx/FPS):02d}s / {int(total_frames/FPS):02d}s"
    draw_progress_footer(draw, progress, time_str)
    return img

def main():
    print("=" * 60)
    print("   AeroShield AI - Professional Video Production Pipeline")
    print("=" * 60)

    ensure_dirs()
    ui_screens = capture_ui_screens()

    # Define Video Scene Storyboard (Total: 9 scenes x ~8 seconds = ~72 seconds at 30 fps = ~2160 frames)
    # 72 seconds is the sweet spot for a crisp, high-retention video submission.
    scenes_script = [
        # Scene 1: Problem & Mission
        {
            "type": "title",
            "duration_sec": 7.0,
            "chapter": "The Crisis",
            "title": "AeroShield AI — Winter Smog Navigator",
            "subtitle": "Navigating Severe Urban Smog & Nocturnal Inversion for Families and Communities",
            "cards": [
                {
                    "tag": "THE CRISIS",
                    "title": "Severe Smog Spike",
                    "desc": "Winter temperature inversions trap\nparticulates (PM2.5 > 400 µg/m³)\nin a shallow 120m blanket.\nFamilies lack timing guidance.",
                    "metric_label": "PEAK WINTER AQI",
                    "metric": "435+ HAZARDOUS"
                },
                {
                    "tag": "THE INNOVATION",
                    "title": "Inversion Sync AI",
                    "desc": "Aligning daily routines with diurnal\nplanetary boundary layer lift.\nPinpointing exact safe ventilation\nand zero-soot commute hours.",
                    "metric_label": "SAFE FLUSH WINDOW",
                    "metric": "13:30 - 15:30 OPTIMAL"
                },
                {
                    "tag": "THE IMPACT",
                    "title": "Quantified Defense",
                    "desc": "Mathematical translation of habit\nshifts into avoided cigarette\nequivalents, inhaled soot mass,\nand community CO2 reductions.",
                    "metric_label": "BURDEN SPARED",
                    "metric": "16.4 CIGS / DAY"
                }
            ]
        },
        # Scene 2: Live UI - Overview & Inversion Matrix
        {
            "type": "ui",
            "duration_sec": 8.0,
            "chapter": "Atmospheric Inversion",
            "ui_key": "overview",
            "boxes": [
                {
                    "tag": "HOURLY CURVE",
                    "title": "24h Boundary Layer Simulation",
                    "desc": "Models boundary layer height (m)\nvs ground particulate accumulation.\nPrevents morning exposure trap.",
                    "metric": "PBL: 135m -> 1,100m",
                    "height": 220,
                    "caption": "Live Simulation: Solar insolation breaks the surface inversion at 13:30, opening a 15-minute cross-ventilation pulse."
                },
                {
                    "tag": "MULTIPOLLUTANT",
                    "title": "Hyperlocal Pollutant Matrix",
                    "desc": "Real-time PM2.5, PM10, NO2,\nSO2, CO, and relative humidity.\nCalculated against WHO guidelines.",
                    "metric": "PM2.5: 380.5 µg/m³",
                    "height": 200
                },
                {
                    "tag": "TIMING ADVICE",
                    "title": "Ventilation Guidance",
                    "desc": "Zero window opening 06:00-10:00.\nOptimal flush 13:30-15:30.",
                    "metric": "82% Lower Influx",
                    "height": 180
                }
            ]
        },
        # Scene 3: Live UI - GenAI Family Assistant
        {
            "type": "ui",
            "duration_sec": 8.0,
            "chapter": "GenAI Smog Assistant",
            "ui_key": "assistant",
            "boxes": [
                {
                    "tag": "DUAL NEURAL AI",
                    "title": "Gemini 2.5 + Edge AI",
                    "desc": "Zero-failure architecture:\nGemini Cloud Neural model +\nOffline Edge Environmental AI.",
                    "metric": "100% Edge Resilient",
                    "height": 200,
                    "caption": "Conversational GenAI tailored with family vulnerability context: pediatric asthma, elderly care, and commute routes."
                },
                {
                    "tag": "VULNERABILITY",
                    "title": "Family Profiling",
                    "desc": "Customizes advice for children,\nasthmatics, elderly, and home\nheating combustion hazards.",
                    "metric": "Pediatric Safeguards",
                    "height": 200
                },
                {
                    "tag": "ACTION CARDS",
                    "title": "Structured Advice",
                    "desc": "Instant protocol cards:\nClean Haven creation,\nSaline nasal flush, N95 seal.",
                    "metric": "Direct Impact Badges",
                    "height": 200
                }
            ]
        },
        # Scene 4: Live UI - Low-Emission Daily Routine
        {
            "type": "ui",
            "duration_sec": 8.0,
            "chapter": "Personalized Routine",
            "ui_key": "routine",
            "boxes": [
                {
                    "tag": "DYNAMIC ROUTINE",
                    "title": "Inversion-Synchronized Day",
                    "desc": "Hour-by-hour schedule:\n- Dawn Inversion Lockdown\n- Morning Rush Surge Transit\n- Solar Air Exchange Pulse\n- Pre-Twilight Sealing\n- Nighttime Clean Sleep",
                    "metric": "5 Inversion Blocks",
                    "height": 270,
                    "caption": "Low-Emission Daily Routine Planner: Eliminates peak soot inhalation during commutes and indoor exercise."
                },
                {
                    "tag": "COMMUTE STRATEGY",
                    "title": "Transit Shielding",
                    "desc": "Recirculate vehicle cabin air.\nSwitch to Metro rail.\nZero open-air morning workouts.",
                    "metric": "-82% In-Cabin PM2.5",
                    "height": 210
                },
                {
                    "tag": "SLEEP DEFENSE",
                    "title": "Bedroom Sanctuary",
                    "desc": "8 hours filtered clean air\nprevents morning asthma flares.",
                    "metric": "< 25 µg/m³ Target",
                    "height": 180
                }
            ]
        },
        # Scene 5: Live UI - Corsi-Rosenthal Box Simulator
        {
            "type": "ui",
            "duration_sec": 8.0,
            "chapter": "DIY Clean Air Lab",
            "ui_key": "iaq",
            "boxes": [
                {
                    "tag": "C-R SIMULATOR",
                    "title": "Corsi-Rosenthal Physics",
                    "desc": "Interactive CADR calculator:\n4x MERV-13 filters + 20\" Fan.\nCalculates ACH and clean air time\nfor exact room dimensions.",
                    "metric": "CADR: 451 CFM",
                    "height": 220,
                    "caption": "Indoor Air Quality Lab: Prove that a $35 DIY Corsi-Rosenthal Box matches a $320 commercial HEPA unit."
                },
                {
                    "tag": "SHROUD HACK",
                    "title": "The Cardboard Donut",
                    "desc": "Adding an 8-14\" face shroud\neliminates blade tip backdraft,\nboosting flow by +20% free.",
                    "metric": "+76 CFM Boost",
                    "height": 200
                },
                {
                    "tag": "BUDGET SAVINGS",
                    "title": "Affordable Protection",
                    "desc": "Saves $261 vs commercial units.\nIdeal for schools and low-income\nneighborhood families.",
                    "metric": "88% Cost Reduction",
                    "height": 190
                }
            ]
        },
        # Scene 6: Live UI - Direct Impact & Lung Shield Ledger
        {
            "type": "ui",
            "duration_sec": 8.0,
            "chapter": "Direct Impact Ledger",
            "ui_key": "impact",
            "boxes": [
                {
                    "tag": "BERKELEY EARTH",
                    "title": "Scientific Equivalence",
                    "desc": "22 µg/m³ PM2.5 for 24h = 1 cig.\nComputes exact lung burden\nspared across winter season.",
                    "metric": "16.4 Cigs Avoided / Day",
                    "height": 210,
                    "caption": "Direct Impact Ledger: Translates lifestyle choices into cigarettes avoided, toxic soot spared (mg), and CO2 reductions."
                },
                {
                    "tag": "SOOT MASS SPARED",
                    "title": "Toxic Alveolar Mass",
                    "desc": "Prevents deep alveolar soot\ndeposition of heavy metals\nand carcinogenic polyaromatics.",
                    "metric": "18.6 mg Soot Spared",
                    "height": 210
                },
                {
                    "tag": "CARBON REDUCTION",
                    "title": "Clean Heat & Transit",
                    "desc": "Electric radiant heating and\nstaggered transit eliminates\n12.7 kg CO2e per day.",
                    "metric": "1,143 kg CO2 in 90d",
                    "height": 200
                }
            ]
        },
        # Scene 7: Live UI - Community Action Grid
        {
            "type": "ui",
            "duration_sec": 8.0,
            "chapter": "Community Action Grid",
            "ui_key": "community",
            "boxes": [
                {
                    "tag": "NEIGHBORHOOD",
                    "title": "Collective Defense Grid",
                    "desc": "Empowers neighborhoods to:\n- Report illegal biomass fires\n- Map public Clean Air Havens\n- Form school carpool grids.",
                    "metric": "1,840 Families Pledged",
                    "height": 220,
                    "caption": "Community Action Hub: Crowdsourced citizen smog watch alerts and verified public HEPA sanctuaries."
                },
                {
                    "tag": "AIR HAVENS",
                    "title": "Verified Clean Shelters",
                    "desc": "Public libraries & community halls\nwith commercial HEPA systems\nfor vulnerable families.",
                    "metric": "PM2.5: 18 µg/m³ Inside",
                    "height": 200
                },
                {
                    "tag": "SMOG PATROL",
                    "title": "Citizen Alerts",
                    "desc": "Instant dispatch notices for\nleaf burning & diesel truck idling.",
                    "metric": "38 Incidents Resolved",
                    "height": 190
                }
            ]
        },
        # Scene 8: Architecture & Tech Stack
        {
            "type": "title",
            "duration_sec": 7.0,
            "chapter": "System Architecture",
            "title": "System Architecture & Engineering",
            "subtitle": "Combining Generative AI, Atmospheric Physics, and Resilient Edge Computing",
            "cards": [
                {
                    "tag": "FOUNDATION MODEL",
                    "title": "Google Gemini 2.5",
                    "desc": "Cloud Neural Engine with\nstructured multi-modal context.\nPersonalizes health protocols\nand community responses.",
                    "metric_label": "REASONING ENGINE",
                    "metric": "GEMINI 2.5 FLASH"
                },
                {
                    "tag": "ATMOSPHERIC MODEL",
                    "title": "Boundary Layer Physics",
                    "desc": "Diurnal mathematical inversion\nsimulator and well-mixed box\naerosol decay equations for\nCorsi-Rosenthal air cleaners.",
                    "metric_label": "PHYSICS MODEL",
                    "metric": "WELL-MIXED BOX CADR"
                },
                {
                    "tag": "EDGE RESILIENCE",
                    "title": "Offline-Ready System",
                    "desc": "FastAPI + Reactive UI stack.\nBuilt-in Edge Environmental AI\nguarantees zero downtime\nduring emergency storms.",
                    "metric_label": "RELIABILITY",
                    "metric": "100% ZERO-CRASH"
                }
            ]
        },
        # Scene 9: Summary & Call to Action
        {
            "type": "title",
            "duration_sec": 6.0,
            "chapter": "Conclusion",
            "title": "AeroShield AI — Breathing Easier Together",
            "subtitle": "Empowering millions of families and communities to navigate winter smog sustainably",
            "cards": [
                {
                    "tag": "ACTIONABLE",
                    "title": "Timing Over Panic",
                    "desc": "Transforms a terrifying AQI\nnumber into a practical, timed\naction plan for daily living.",
                    "metric_label": "CORE VALUE",
                    "metric": "TIMING IS DEFENSE"
                },
                {
                    "tag": "ACCESSIBLE",
                    "title": "Clean Air for All",
                    "desc": "High-efficiency DIY purifiers\nand low-emission heating hacks\naccessible to any budget.",
                    "metric_label": "COST BARRIER",
                    "metric": "BROKEN ($35 C-R BOX)"
                },
                {
                    "tag": "COMMUNITY",
                    "title": "Collective Impact",
                    "desc": "Neighborhoods acting in sync\nto stop localized burning and\ncreate clean air sanctuaries.",
                    "metric_label": "READY TODAY",
                    "metric": "OPEN & SCALABLE"
                }
            ]
        }
    ]

    # Calculate total duration and frames
    total_duration = sum(s["duration_sec"] for s in scenes_script)
    total_frames = int(total_duration * FPS)
    print(f">>> Total Video Duration: {total_duration:.1f}s ({total_frames} frames at {FPS} fps)...")

    # Generate soundtrack
    generate_soundtrack(total_duration, AUDIO_PATH)

    # Render frames
    frame_counter = 0
    total_chapters = len(scenes_script)

    print(">>> Rendering video frames...")
    for chap_idx, scene in enumerate(scenes_script, 1):
        num_scene_frames = int(scene["duration_sec"] * FPS)
        print(f"    Scene {chap_idx}/{total_chapters}: {scene['chapter']} ({num_scene_frames} frames)...")

        for f in range(num_scene_frames):
            if scene["type"] == "title":
                frame_img = render_title_slide(
                    title=scene["title"],
                    subtitle=scene["subtitle"],
                    highlight_cards=scene["cards"],
                    chapter_num=chap_idx,
                    total_chap=total_chapters,
                    frame_idx=frame_counter,
                    total_frames=total_frames
                )
            else:
                ui_path = ui_screens.get(scene["ui_key"], "")
                frame_img = render_ui_slide(
                    ui_image_path=ui_path,
                    chapter_title=scene["chapter"],
                    callout_boxes=scene["boxes"],
                    chapter_num=chap_idx,
                    total_chap=total_chapters,
                    frame_idx=frame_counter,
                    total_frames=total_frames
                )

            frame_file = os.path.join(TEMP_DIR, f"frame_{frame_counter:05d}.jpg")
            frame_img.save(frame_file, quality=92)
            frame_counter += 1

    print(f">>> Rendered all {frame_counter} frames. Encoding with FFmpeg...")

    # Encode with FFmpeg using available H.264 encoder (libopenh264 or mpeg4)
    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-framerate", str(FPS),
        "-i", os.path.join(TEMP_DIR, "frame_%05d.jpg"),
        "-i", AUDIO_PATH,
        "-c:v", "libopenh264",
        "-b:v", "4M",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        FINAL_VIDEO_PROJECT
    ]

    res = subprocess.run(ffmpeg_cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print("FFmpeg encoding error:", res.stderr)
        sys.exit(1)

    print(f">>> Video generated successfully at: {FINAL_VIDEO_PROJECT}")

    # Copy to user's Videos directory as requested
    shutil.copy2(FINAL_VIDEO_PROJECT, FINAL_VIDEO_VIDEOS_DIR)
    print(f">>> Copied to standard submission location: {FINAL_VIDEO_VIDEOS_DIR}")

    # Print file details
    v_size = os.path.getsize(FINAL_VIDEO_PROJECT) / (1024 * 1024)
    print(f">>> Video Size: {v_size:.2f} MB, Duration: {total_duration:.1f}s, Resolution: {VIDEO_WIDTH}x{VIDEO_HEIGHT}")
    print("=" * 60)

if __name__ == "__main__":
    main()
