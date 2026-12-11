"""
Blender 5.3 Script: Sculpt & Cycles-Render Snowball & Ginger (5 Expressive Moods),
the 3D Brand Logo Heart, and the 3D Kawaii App Icon (512x512 + 192x192).
"""

import math
import os
import sys
import bpy
from mathutils import Euler, Vector

sys.path.insert(0, os.path.dirname(__file__))
from studio import (
    OUT_DIR,
    configure_render,
    get_palette_materials,
    make_3d_text,
    make_bezier_tube,
    make_cone,
    make_cylinder,
    make_heart_mesh,
    make_rounded_box,
    make_sphere,
    make_star_mesh,
    make_torus,
    render_to,
    reset_scene,
    setup_camera,
    setup_studio_lights,
)


def build_eyes_and_mouth(cx, y_front, cz, mood, M, prefix):
    """Sculpts glossy obsidian toy eyes (or happy/sleepy arcs) and kawaii mouth."""
    eye_dx = 0.27
    eye_z = cz + 0.16

    if mood == "sleepy":
        for sign, tag in ((-1, "L"), (1, "R")):
            ex = cx + sign * eye_dx
            make_bezier_tube(
                f"{prefix}_SleepEye_{tag}",
                [(ex - 0.11, y_front, eye_z + 0.02), (ex, y_front - 0.03, eye_z - 0.05), (ex + 0.11, y_front, eye_z + 0.02)],
                bevel_depth=0.038,
                mat=M["eye"],
            )
    elif mood == "cheer":
        for sign, tag in ((-1, "L"), (1, "R")):
            ex = cx + sign * eye_dx
            make_bezier_tube(
                f"{prefix}_CheerEye_{tag}",
                [(ex - 0.11, y_front, eye_z - 0.03), (ex, y_front - 0.03, eye_z + 0.07), (ex + 0.11, y_front, eye_z - 0.03)],
                bevel_depth=0.04,
                mat=M["eye"],
            )
    else:
        for sign, tag in ((-1, "L"), (1, "R")):
            ex = cx + sign * eye_dx
            rad = 0.125 if mood == "peek" else 0.11
            make_sphere(f"{prefix}_Eye_{tag}", (ex, y_front - 0.02, eye_z), radius=rad, scale=(0.95, 0.72, 1.08), mat=M["eye"])
            # Tiny glossy specular catchlight bead for extra Nintendo/Pixar sparkle
            make_sphere(
                f"{prefix}_Shine_{tag}",
                (ex - 0.04, y_front - 0.105, eye_z + 0.045),
                radius=0.034,
                mat=M["icing"],
            )
            if mood == "peek":
                make_sphere(
                    f"{prefix}_Shine2_{tag}",
                    (ex + 0.03, y_front - 0.10, eye_z - 0.035),
                    radius=0.018,
                    mat=M["icing"],
                )
            if mood == "sad":
                make_bezier_tube(
                    f"{prefix}_Brow_{tag}",
                    [
                        (ex - sign * 0.09, y_front - 0.03, eye_z + 0.19),
                        (ex + sign * 0.09, y_front - 0.03, eye_z + 0.12),
                    ],
                    bevel_depth=0.028,
                    mat=M["ink"],
                )

    # Rosy 3D plush blush cheeks
    for sign, tag in ((-1, "L"), (1, "R")):
        make_sphere(
            f"{prefix}_Cheek_{tag}",
            (cx + sign * 0.44, y_front + 0.07, cz - 0.02),
            radius=0.14,
            scale=(1.22, 0.45, 0.72),
            rotation=(0, 0, sign * -0.25),
            mat=M["blush"],
        )

    # Mouth
    mz = cz - 0.15
    if mood == "sad":
        make_bezier_tube(
            f"{prefix}_Mouth",
            [(cx - 0.12, y_front - 0.01, mz - 0.05), (cx, y_front - 0.03, mz + 0.03), (cx + 0.12, y_front - 0.01, mz - 0.05)],
            bevel_depth=0.03,
            mat=M["ink"],
        )
    elif mood == "sleepy":
        make_sphere(f"{prefix}_MouthO", (cx, y_front - 0.02, mz - 0.01), radius=0.065, scale=(1, 0.6, 1.1), mat=M["coral_heart"])
    elif mood == "cheer":
        make_bezier_tube(
            f"{prefix}_Mouth",
            [(cx - 0.16, y_front - 0.01, mz + 0.04), (cx, y_front - 0.04, mz - 0.09), (cx + 0.16, y_front - 0.01, mz + 0.04)],
            bevel_depth=0.042,
            mat=M["candy_red"],
        )
    else:
        make_bezier_tube(
            f"{prefix}_Mouth",
            [(cx - 0.13, y_front - 0.01, mz + 0.02), (cx, y_front - 0.04, mz - 0.06), (cx + 0.13, y_front - 0.01, mz + 0.02)],
            bevel_depth=0.032,
            mat=M["ink"],
        )


def build_snowball(cx, cz, mood, M):
    """Sculpts Snowball — plush round snow friend in a chunky pine beanie & candy-red scarf."""
    tilt_y = 0.08 if mood == "sleepy" else (-0.06 if mood == "cheer" else 0.0)
    z_lift = 0.12 if mood == "cheer" else 0.0

    # Chubby snow head/body sphere
    make_sphere("Snow_Body", (cx, 0.0, cz + z_lift), radius=0.82, scale=(1.04, 0.94, 0.96), mat=M["snow"])

    # Knitted pine beanie cap tilted slightly jauntily
    beanie_z = cz + z_lift + 0.56
    make_sphere("Snow_BeanieDome", (cx - 0.05, 0.02, beanie_z), radius=0.64, scale=(1.04, 0.96, 0.78), rotation=(0.1, -0.14, 0), mat=M["pine"])
    # Chunky folded knitted brim
    make_torus("Snow_BeanieBrim", (cx - 0.05, 0.0, beanie_z - 0.08), major_r=0.58, minor_r=0.14, scale=(1.04, 0.96, 0.92), rotation=(0.12, -0.14, 0), mat=M["pine_bright"])
    # Fluffy golden pom-pom on top
    make_sphere("Snow_PomPom", (cx - 0.16, 0.06, beanie_z + 0.54), radius=0.2, mat=M["gold_matte"])

    # Candy-red cozy scarf wrapped around chin + hanging scarf tail
    make_torus("Snow_ScarfRing", (cx, -0.02, cz + z_lift - 0.54), major_r=0.62, minor_r=0.17, scale=(1.05, 0.95, 0.9), mat=M["candy_red"])
    make_rounded_box("Snow_ScarfTail", (cx - 0.36, -0.45, cz + z_lift - 0.85), size=(0.28, 0.14, 0.54), bevel=0.05, rotation=(0.18, 0.2, 0.08), mat=M["cranberry"])
    # Gold stripe accent on scarf tail
    make_rounded_box("Snow_ScarfStripe", (cx - 0.39, -0.49, cz + z_lift - 0.98), size=(0.29, 0.15, 0.08), bevel=0.02, rotation=(0.18, 0.2, 0.08), mat=M["gold_matte"])

    # Cute little carrot nose
    make_cone("Snow_Nose", (cx + 0.04, -0.82, cz + z_lift + 0.02), r1=0.095, r2=0.018, depth=0.28, rotation=(math.pi / 2 + 0.06, 0.0, -0.25), mat=M["carrot"])

    # Waving / cheering / drooping left mitten
    arm_z = cz + z_lift + (0.34 if mood == "cheer" else (0.14 if mood == "wave" else -0.22))
    arm_x = cx - 0.94
    make_sphere("Snow_MittenL", (arm_x, -0.14, arm_z), radius=0.22, scale=(1.15, 0.85, 0.92), rotation=(0, -0.4 if mood != "sad" else 0.3, 0), mat=M["candy_red"])
    make_torus("Snow_CuffL", (arm_x + 0.14, -0.12, arm_z - 0.08), major_r=0.14, minor_r=0.055, rotation=(0, 1.1, 0), mat=M["snow"])

    # Inner holding mitten gripping the left half of the heart
    make_sphere("Snow_MittenR", (cx + 0.86, -0.34, cz + z_lift - 0.12), radius=0.18, scale=(1.1, 0.85, 0.88), mat=M["candy_red"])

    build_eyes_and_mouth(cx, -0.75, cz + z_lift + 0.02, mood, M, "Snow")


def build_ginger(cx, cz, mood, M):
    """Sculpts Ginger — warm baked gingerbread friend with royal icing trim, holly sprig & mint bow tie."""
    z_lift = 0.12 if mood == "cheer" else 0.0

    # Plump cookie head/body
    make_sphere("Ginger_Body", (cx, 0.0, cz + z_lift), radius=0.82, scale=(1.04, 0.88, 0.96), mat=M["ginger"])

    # Wavy piped royal-icing hairline ribbon across forehead
    wave_pts = []
    for k in range(13):
        t = k / 12.0
        ang = -1.05 + t * 2.1
        wx = cx + math.sin(ang) * 0.72
        wy = -math.cos(ang) * 0.64 - 0.08
        wz = cz + z_lift + 0.44 + math.sin(k * 1.55) * 0.085
        wave_pts.append((wx, wy, wz))
    make_bezier_tube("Ginger_IcingWave", wave_pts, bevel_depth=0.068, mat=M["icing"])

    # Sculpted holly leaves & glossy ruby berries tucked on upper-right side
    hx, hy, hz = cx + 0.56, -0.32, cz + z_lift + 0.68
    make_sphere("Ginger_Leaf1", (hx + 0.16, hy + 0.04, hz + 0.06), radius=0.22, scale=(1.45, 0.35, 0.65), rotation=(0.1, -0.45, 0.25), mat=M["pine"])
    make_sphere("Ginger_Leaf2", (hx - 0.12, hy + 0.06, hz + 0.14), radius=0.2, scale=(1.35, 0.35, 0.62), rotation=(0.1, 0.52, -0.2), mat=M["pine_bright"])
    make_sphere("Ginger_Berry1", (hx + 0.0, hy - 0.09, hz + 0.02), radius=0.1, mat=M["candy_red"])
    make_sphere("Ginger_Berry2", (hx + 0.11, hy - 0.07, hz - 0.05), radius=0.09, mat=M["candy_red"])

    # Mint pastel bow tie + gold knot under chin
    bz = cz + z_lift - 0.66
    make_sphere("Ginger_BowL", (cx - 0.2, -0.56, bz), radius=0.18, scale=(1.25, 0.65, 0.88), rotation=(0, 0.22, -0.15), mat=M["mint"])
    make_sphere("Ginger_BowR", (cx + 0.2, -0.56, bz), radius=0.18, scale=(1.25, 0.65, 0.88), rotation=(0, -0.22, 0.15), mat=M["mint"])
    make_sphere("Ginger_BowKnot", (cx, -0.62, bz), radius=0.11, mat=M["gold"])

    # Waving / cheering / drooping right mitten
    arm_z = cz + z_lift + (0.34 if mood == "cheer" else (0.14 if mood == "wave" else -0.22))
    arm_x = cx + 0.94
    make_sphere("Ginger_MittenR", (arm_x, -0.14, arm_z), radius=0.22, scale=(1.15, 0.85, 0.92), rotation=(0, 0.4 if mood != "sad" else -0.3, 0), mat=M["mint"])
    make_torus("Ginger_CuffR", (arm_x - 0.14, -0.12, arm_z - 0.08), major_r=0.14, minor_r=0.055, rotation=(0, -1.1, 0), mat=M["icing"])

    # Inner holding mitten gripping right half of the heart
    make_sphere("Ginger_MittenL", (cx - 0.86, -0.34, cz + z_lift - 0.12), radius=0.18, scale=(1.1, 0.85, 0.88), mat=M["mint"])

    build_eyes_and_mouth(cx, -0.71, cz + z_lift + 0.02, mood, M, "Ginger")


def build_center_split_heart(M, mood):
    """Puffy 3D stitched two-half heart held between Snowball and Ginger."""
    z_lift = 0.08 if mood == "cheer" else 0.0
    gap = 0.045
    make_heart_mesh("HeartHalfL", location=(-gap, -0.42, -0.05 + z_lift), scale=0.62, thickness=0.24, side="left", mat=M["candy_red"])
    make_heart_mesh("HeartHalfR", location=(gap, -0.42, -0.05 + z_lift), scale=0.62, thickness=0.24, side="right", mat=M["gold_matte"])

    # Tiny floating gold sparkles or sleepy Zzz or sad teardrop
    if mood == "cheer":
        make_star_mesh("SparkL", location=(-2.35, -0.2, 0.88), outer_r=0.26, inner_r=0.11, points_n=4, thickness=0.07, mat=M["gold"])
        make_star_mesh("SparkR", location=(2.35, -0.2, 0.92), outer_r=0.28, inner_r=0.12, points_n=4, thickness=0.07, mat=M["gold"])
        make_star_mesh("SparkTop", location=(0.0, -0.25, 0.98), outer_r=0.2, inner_r=0.08, points_n=4, thickness=0.06, mat=M["candy_red"])
    elif mood == "sleepy":
        make_3d_text("Z1", "z", location=(2.18, -0.2, 0.72), size=0.45, extrude=0.06, bevel=0.02, mat=M["mint"])
        make_3d_text("Z2", "z", location=(2.48, -0.2, 1.08), size=0.34, extrude=0.05, bevel=0.018, mat=M["blush"])
    elif mood == "peek":
        make_star_mesh("PeekStar", location=(0.0, -0.28, 0.88), outer_r=0.2, inner_r=0.08, points_n=4, thickness=0.05, mat=M["gold"])
    elif mood == "sad":
        # Tiny glossy ice-blue teardrop by Snowball
        make_sphere("TearDrop", (-1.92, -0.68, -0.15), radius=0.09, scale=(0.78, 0.78, 1.35), mat=M["ice_blue"])


def render_mascot_moods():
    for mood in ("wave", "peek", "cheer", "sleepy", "sad"):
        scene = reset_scene()
        configure_render(scene, width=680, height=380, samples=34, transparent=True)
        setup_studio_lights(scene, target=(0, 0, 0.08), scale=1.2)
        setup_camera(scene, location=(0.0, -8.5, 0.62), target=(0.0, 0.0, 0.06), lens=54)
        M = get_palette_materials()

        build_snowball(-1.38, 0.0, mood, M)
        build_ginger(1.38, 0.0, mood, M)
        build_center_split_heart(M, mood)
        render_to(scene, f"mascot-{mood}.png")


def render_brand_logo_and_app_icons():
    """Renders the 3D kawaii split-heart brand logo and 3D PWA App Icon (512 & 192)."""
    # 1. Transparent 3D brand logo (256x256)
    scene = reset_scene()
    configure_render(scene, width=256, height=256, samples=40, transparent=True)
    setup_studio_lights(scene, target=(0, 0, 0.0), scale=0.95)
    setup_camera(scene, location=(0.0, -5.4, 0.22), target=(0.0, 0.0, 0.02), lens=54)
    M = get_palette_materials()

    make_heart_mesh("LogoL", location=(-0.035, 0.0, -0.05), scale=1.08, thickness=0.38, side="left", mat=M["candy_red"])
    make_heart_mesh("LogoR", location=(0.035, 0.0, -0.05), scale=1.08, thickness=0.38, side="right", mat=M["gold_matte"])

    # Glossy kawaii eyes, rosy blush & smile across the split heart
    for sign, tag in ((-1, "L"), (1, "R")):
        make_sphere(f"LogoEye_{tag}", (sign * 0.44, -0.36, 0.08), radius=0.11, scale=(0.95, 0.7, 1.05), mat=M["eye"])
        make_sphere(f"LogoShine_{tag}", (sign * 0.44 - 0.035, -0.43, 0.12), radius=0.032, mat=M["icing"])
        make_sphere(f"LogoBlush_{tag}", (sign * 0.62, -0.33, -0.1), radius=0.12, scale=(1.2, 0.45, 0.72), mat=M["blush"])

    make_bezier_tube(
        "LogoSmile",
        [(-0.2, -0.39, -0.14), (0.0, -0.43, -0.26), (0.2, -0.39, -0.14)],
        bevel_depth=0.044,
        mat=M["ink"],
    )
    # Little holly sprig on top
    make_sphere("LogoLeafL", (-0.3, -0.12, 0.84), radius=0.25, scale=(1.45, 0.35, 0.62), rotation=(0.1, 0.38, 0), mat=M["pine"])
    make_sphere("LogoLeafR", (0.3, -0.12, 0.84), radius=0.25, scale=(1.45, 0.35, 0.62), rotation=(0.1, -0.38, 0), mat=M["pine_bright"])
    make_sphere("LogoBerry", (0.0, -0.26, 0.82), radius=0.15, mat=M["candy_red"])
    render_to(scene, "brand-logo.png")

    # 2. 3D App Icon (512x512 & 192x192) on soft plush pastel pillow tile!
    make_rounded_box("IconTile", (0.0, 0.58, 0.02), size=(3.1, 0.54, 3.1), bevel=0.52, mat=M["cream"])
    make_torus("IconSparkL", (-1.1, 0.25, 1.08), major_r=0.14, minor_r=0.038, rotation=(math.pi / 2, 0, 0), mat=M["mint"])
    make_star_mesh("IconStarR", location=(1.08, 0.22, 1.08), outer_r=0.24, inner_r=0.1, points_n=4, thickness=0.055, mat=M["gold"])

    configure_render(scene, width=512, height=512, samples=44, transparent=True)
    setup_camera(scene, location=(0.0, -6.1, 0.14), target=(0.0, 0.0, 0.02), lens=52)
    img_dir = os.path.abspath(os.path.join(OUT_DIR, ".."))
    render_to(scene, os.path.join(img_dir, "icon-512.png"))

    configure_render(scene, width=192, height=192, samples=32, transparent=True)
    render_to(scene, os.path.join(img_dir, "icon-192.png"))


if __name__ == "__main__":
    render_mascot_moods()
    render_brand_logo_and_app_icons()
