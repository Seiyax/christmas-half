"""
Blender 5.3 Script: Sculpt & Cycles-Render the Complete Heirloom Analog Studio
3D Icon Collection (walnut, matte bisque, brushed brass, lacquer-red, dark spruce).
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from studio import (
    configure_render,
    get_palette_materials,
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


def new_icon_scene(size=220, samples=30, cam_loc=(0, -4.3, 0.45), target=(0, 0, 0.04)):
    scene = reset_scene()
    configure_render(scene, width=size, height=size, samples=samples, transparent=True)
    setup_studio_lights(scene, target=target, scale=0.9)
    setup_camera(scene, location=cam_loc, target=target, lens=56)
    return scene, get_palette_materials()


def render_all_icons():
    # 1. Rangefinder Film Camera (black leatherette + brushed brass top plate + crimson shutter dot)
    s, M = new_icon_scene()
    make_rounded_box("CamBody", (0, 0, -0.06), size=(1.78, 0.86, 1.12), bevel=0.10, rotation=(0, 0, 0.14), mat=M["charcoal"])
    make_rounded_box("CamTop", (0, 0.0, 0.42), size=(1.78, 0.86, 0.34), bevel=0.07, rotation=(0, 0, 0.14), mat=M["brass"])
    make_cylinder("LensOuter", (0.06, -0.50, -0.06), radius=0.44, depth=0.34, rotation=(math.pi / 2, 0, 0.14), mat=M["brass"], bevel=0.04)
    make_cylinder("LensBarrel", (0.06, -0.60, -0.06), radius=0.36, depth=0.22, rotation=(math.pi / 2, 0, 0.14), mat=M["charcoal"], bevel=0.03)
    make_cylinder("LensGlass", (0.06, -0.67, -0.06), radius=0.28, depth=0.12, rotation=(math.pi / 2, 0, 0.14), mat=M["glass_lens"], bevel=0.02)
    make_cylinder("ShutterBtn", (-0.54, -0.06, 0.66), radius=0.13, depth=0.16, mat=M["lacquer_red"], bevel=0.04)
    make_rounded_box("Viewfinder", (0.48, -0.44, 0.42), size=(0.30, 0.08, 0.18), bevel=0.02, rotation=(0, 0, 0.14), mat=M["glass_lens"])
    render_to(s, "ico-camera.png")

    # 2. Mini Archival Keepsake Parcel
    s, M = new_icon_scene()
    make_rounded_box("GBox", (0, 0, -0.18), size=(1.36, 1.24, 1.02), bevel=0.07, rotation=(0, 0, 0.22), mat=M["linen"])
    make_rounded_box("GLid", (0, 0, 0.40), size=(1.50, 1.38, 0.30), bevel=0.06, rotation=(0, 0, 0.22), mat=M["spruce"])
    make_rounded_box("GRib1", (0, 0, 0.04), size=(0.24, 1.42, 1.44), bevel=0.02, rotation=(0, 0, 0.22), mat=M["lacquer_red"])
    make_rounded_box("GRib2", (0, 0, 0.04), size=(1.54, 0.24, 1.44), bevel=0.02, rotation=(0, 0, 0.22), mat=M["lacquer_red"])
    make_torus("GBowL", (-0.26, -0.04, 0.72), major_r=0.23, minor_r=0.09, rotation=(math.pi / 2, 0.3, 0.22), mat=M["brass"])
    make_torus("GBowR", (0.26, -0.04, 0.72), major_r=0.23, minor_r=0.09, rotation=(math.pi / 2, -0.3, 0.22), mat=M["brass"])
    render_to(s, "ico-gift.png")

    # 3. 35mm B&W Film Roll Canister (matte charcoal + brushed brass spool + silver leader)
    s, M = new_icon_scene()
    make_cylinder("Can", (-0.12, 0, 0), radius=0.56, depth=1.32, rotation=(0.12, 0.18, 0), mat=M["charcoal"], bevel=0.05)
    make_cylinder("CapTop", (-0.23, -0.02, 0.66), radius=0.60, depth=0.14, rotation=(0.12, 0.18, 0), mat=M["brass"], bevel=0.03)
    make_cylinder("Spool", (-0.28, -0.03, 0.84), radius=0.20, depth=0.22, rotation=(0.12, 0.18, 0), mat=M["brass"], bevel=0.02)
    make_cylinder("Label", (-0.12, 0, 0), radius=0.575, depth=0.56, rotation=(0.12, 0.18, 0), mat=M["linen"])
    make_rounded_box("StripOut", (0.62, -0.08, -0.08), size=(0.74, 0.06, 0.80), bevel=0.02, rotation=(0.08, 0.18, -0.14), mat=M["pewter"])
    render_to(s, "ico-film-bw.png")

    # 4. Frost Theme Swatch (6-point crystal snowflake on brass hub)
    s, M = new_icon_scene(cam_loc=(0, -4.3, 0.12), target=(0, 0, 0))
    for i in range(6):
        ang = (math.pi / 3) * i
        dx, dz = math.sin(ang), math.cos(ang)
        make_bezier_tube(f"Arm_{i}", [(0, 0, 0), (dx * 0.96, 0, dz * 0.96)], bevel_depth=0.075, mat=M["frost"])
        for sgn in (-1, 1):
            a2 = ang + sgn * 0.72
            p0 = (dx * 0.56, 0, dz * 0.56)
            p1 = (p0[0] + math.sin(a2) * 0.34, 0, p0[2] + math.cos(a2) * 0.34)
            make_bezier_tube(f"Prong_{i}_{sgn}", [p0, p1], bevel_depth=0.055, mat=M["frost"])
    make_cylinder("SnowHub", (0, -0.04, 0), radius=0.22, depth=0.14, rotation=(math.pi / 2, 0, 0), mat=M["brass"], bevel=0.03)
    render_to(s, "ico-film-snowy.png")

    # 5. Holly / Spruce Theme Swatch
    s, M = new_icon_scene()
    make_sphere("HLeafL", (-0.54, 0.08, 0.08), radius=0.42, scale=(1.55, 0.28, 0.54), rotation=(0.1, 0.38, 0), mat=M["spruce"])
    make_sphere("HLeafR", (0.54, 0.08, 0.08), radius=0.42, scale=(1.55, 0.28, 0.54), rotation=(0.1, -0.38, 0), mat=M["spruce_mid"])
    make_sphere("HB1", (-0.21, -0.24, -0.12), radius=0.23, mat=M["lacquer_red"])
    make_sphere("HB2", (0.21, -0.24, -0.12), radius=0.23, mat=M["lacquer_red"])
    make_sphere("HB3", (0.0, -0.30, 0.16), radius=0.24, mat=M["deep_crimson"])
    render_to(s, "ico-theme-holly.png")

    # 6. Peppermint Theme Swatch (porcelain + lacquer crimson spiral cane)
    s, M = new_icon_scene()
    cane_pts = [
        (0.28, 0, -0.88),
        (0.28, 0, 0.38),
        (0.22, 0, 0.78),
        (-0.14, 0, 0.94),
        (-0.50, 0, 0.74),
        (-0.54, 0, 0.40),
    ]
    make_bezier_tube("CaneBase", cane_pts, bevel_depth=0.19, mat=M["ivory_gloss"])
    make_sphere("CaneCapBot", (0.28, 0, -0.88), radius=0.19, mat=M["ivory_gloss"])
    make_sphere("CaneCapTop", (-0.54, 0, 0.40), radius=0.19, mat=M["ivory_gloss"])
    for k, (sx, sz, rx, ry) in enumerate([
        (0.28, -0.56, 0.35, 0.42),
        (0.28, -0.12, 0.35, 0.42),
        (0.28, 0.30, 0.35, 0.42),
        (0.08, 0.85, 0.25, 1.15),
        (-0.46, 0.65, 0.25, -0.85),
    ]):
        make_torus(f"Stripe_{k}", (sx, 0, sz), major_r=0.188, minor_r=0.068, rotation=(rx, ry, 0), mat=M["lacquer_red"])
    render_to(s, "ico-theme-candy.png")

    # 7. Heirloom Wood & Linen Theme Swatch ("Ginger" / Atelier Oak — zero cartoon cookie!)
    s, M = new_icon_scene()
    make_rounded_box("WoodFrame", (0, 0, 0), size=(1.58, 0.26, 1.66), bevel=0.08, rotation=(0.06, -0.08, 0.1), mat=M["beech"])
    make_rounded_box("LinenMat", (0, -0.12, 0), size=(1.18, 0.10, 1.26), bevel=0.04, rotation=(0.06, -0.08, 0.1), mat=M["linen"])
    make_rounded_box("InnerPhoto", (0, -0.18, 0), size=(0.76, 0.06, 0.84), bevel=0.02, rotation=(0.06, -0.08, 0.1), mat=M["charcoal"])
    for sx, sz in [(-0.62, 0.66), (0.62, 0.66), (-0.62, -0.66), (0.62, -0.66)]:
        make_sphere(f"Tack_{sx}_{sz}", (sx, -0.15, sz), radius=0.055, mat=M["brass"])
    render_to(s, "ico-theme-ginger.png")

    # 8. Antique Brass Studio Bell (Sound On)
    s, M = new_icon_scene()
    make_sphere("Bell", (0, 0, -0.06), radius=0.80, mat=M["brass"])
    make_torus("BellRim", (0, 0, -0.12), major_r=0.80, minor_r=0.07, mat=M["brass_warm"])
    make_cylinder("BellLoop", (0, 0, 0.82), radius=0.18, depth=0.16, mat=M["brass"], bevel=0.03)
    make_torus("BellBowL", (-0.24, -0.20, 0.74), major_r=0.20, minor_r=0.075, rotation=(math.pi / 2, 0.3, 0), mat=M["lacquer_red"])
    make_torus("BellBowR", (0.24, -0.20, 0.74), major_r=0.20, minor_r=0.075, rotation=(math.pi / 2, -0.3, 0), mat=M["lacquer_red"])
    make_sphere("BellSlotL", (-0.26, -0.78, -0.26), radius=0.10, mat=M["charcoal"])
    make_sphere("BellSlotR", (0.26, -0.78, -0.26), radius=0.10, mat=M["charcoal"])
    make_bezier_tube("BellCut", [(-0.26, -0.79, -0.26), (0.26, -0.79, -0.26)], bevel_depth=0.052, mat=M["charcoal"])
    render_to(s, "ico-bell.png")

    # 9. Muted Pewter Bell (Sound Off)
    s, M = new_icon_scene()
    make_sphere("BellM", (0, 0, -0.06), radius=0.78, mat=M["pewter"])
    make_torus("BellRimM", (0, 0, -0.12), major_r=0.78, minor_r=0.068, mat=M["linen"])
    make_bezier_tube("Slash", [(-0.84, -0.88, 0.76), (0.84, -0.88, -0.76)], bevel_depth=0.10, mat=M["lacquer_red"])
    render_to(s, "ico-bell-mute.png")

    # 10. Authentic B&W 4-Frame Analog Film Strip Icon
    s, M = new_icon_scene()
    make_rounded_box("StripPaper", (0, 0, 0), size=(1.04, 0.14, 1.92), bevel=0.04, rotation=(0, 0.1, 0.08), mat=M["ivory_gloss"])
    for idx, z in enumerate((0.64, 0.22, -0.20, -0.62)):
        col = M["charcoal"] if idx % 2 == 0 else M["silver_photo"]
        make_rounded_box(f"Slot_{idx}", (0, -0.08, z), size=(0.80, 0.05, 0.34), bevel=0.015, rotation=(0, 0.1, 0.08), mat=col)
    make_heart_mesh("StripMiniHeart", location=(0.0, -0.14, 0.64), scale=0.17, thickness=0.16, side="both", mat=M["lacquer_red"])
    render_to(s, "ico-strip.png")

    # 11. Authentic B&W 2x2 Contact Sheet Icon
    s, M = new_icon_scene()
    make_rounded_box("GridCard", (0, 0, 0), size=(1.76, 0.16, 1.54), bevel=0.06, rotation=(0.06, -0.08, 0.06), mat=M["ivory_gloss"])
    tiles = [(-0.40, 0.34, "charcoal"), (0.40, 0.34, "silver_photo"), (-0.40, -0.34, "silver_photo"), (0.40, -0.34, "charcoal")]
    for idx, (tx, tz, c) in enumerate(tiles):
        make_rounded_box(f"Tile_{idx}", (tx, -0.10, tz), size=(0.68, 0.06, 0.54), bevel=0.02, rotation=(0.06, -0.08, 0.06), mat=M[c])
    make_star_mesh("GridBrass", location=(0.64, -0.16, 0.58), outer_r=0.16, inner_r=0.06, points_n=4, thickness=0.04, mat=M["brass"])
    render_to(s, "ico-grid.png")

    # 12. Architectural 4-Point Brass Star
    s, M = new_icon_scene()
    make_star_mesh("BigStar", location=(-0.06, 0, 0.02), outer_r=0.92, inner_r=0.34, points_n=4, thickness=0.13, mat=M["brass"])
    make_star_mesh("SmallStar", location=(0.74, -0.08, 0.62), outer_r=0.30, inner_r=0.11, points_n=4, thickness=0.07, mat=M["lacquer_red"])
    render_to(s, "ico-sparkle.png")

    # 13. Turned Walnut & Brass Fountain Pen
    s, M = new_icon_scene()
    make_cylinder("PenBody", (0.04, 0, 0.10), radius=0.20, depth=1.50, rotation=(0, -0.68, 0), mat=M["walnut"], bevel=0.04)
    make_cone("PenNib", (-0.54, 0, -0.58), r1=0.20, r2=0.025, depth=0.44, rotation=(0, -0.68 + math.pi, 0), mat=M["brass"])
    make_cylinder("PenBand", (0.36, 0, 0.52), radius=0.22, depth=0.18, rotation=(0, -0.68, 0), mat=M["brass"], bevel=0.02)
    make_sphere("PenCap", (0.58, 0, 0.78), radius=0.20, mat=M["lacquer_red"])
    render_to(s, "ico-pen.png")

    # 14. Archival Christmas QR Pass Ticket Icon
    s, M = new_icon_scene()
    make_rounded_box("QrCard", (0, 0, 0), size=(1.64, 0.18, 1.82), bevel=0.06, rotation=(0.04, -0.06, 0.06), mat=M["ivory_gloss"])
    for fx, fz, col in [(-0.42, 0.44, "lacquer_red"), (0.42, 0.44, "lacquer_red"), (-0.42, -0.44, "lacquer_red"), (0.42, -0.44, "spruce")]:
        make_rounded_box(f"QrEye_{fx}_{fz}", (fx, -0.12, fz), size=(0.42, 0.08, 0.42), bevel=0.03, rotation=(0.04, -0.06, 0.06), mat=M[col])
    make_heart_mesh("QrHeart", location=(0.0, -0.16, 0.0), scale=0.26, thickness=0.28, side="both", mat=M["brass"])
    render_to(s, "ico-qr.png")

    # 15. Download Arrow (Brushed Brass + Spruce Tray)
    s, M = new_icon_scene()
    make_rounded_box("DlTray", (0, 0, -0.66), size=(1.58, 0.36, 0.22), bevel=0.04, mat=M["spruce"])
    make_cylinder("DlStem", (0, 0, 0.32), radius=0.18, depth=0.90, mat=M["brass"], bevel=0.03)
    make_cone("DlHead", (0, 0, -0.20), r1=0.44, r2=0.035, depth=0.48, rotation=(math.pi, 0, 0), mat=M["brass"])
    render_to(s, "ico-download.png")

    # 16. Share Arrow (Lacquer Red + Linen Tray)
    s, M = new_icon_scene()
    make_rounded_box("ShBox", (0, 0, -0.34), size=(1.40, 0.30, 0.90), bevel=0.06, mat=M["linen"])
    make_cylinder("ShStem", (0, -0.08, 0.14), radius=0.17, depth=0.92, mat=M["lacquer_red"], bevel=0.03)
    make_cone("ShHead", (0, -0.08, 0.66), r1=0.42, r2=0.035, depth=0.46, mat=M["lacquer_red"])
    render_to(s, "ico-share.png")

    # 17. Beamed Musical Note (Brass stems + Lacquer Red heads)
    s, M = new_icon_scene()
    make_sphere("NoteHead1", (-0.46, 0, -0.54), radius=0.30, scale=(1.18, 0.68, 0.88), rotation=(0, 0.24, 0), mat=M["lacquer_red"])
    make_sphere("NoteHead2", (0.42, 0, -0.36), radius=0.30, scale=(1.18, 0.68, 0.88), rotation=(0, 0.24, 0), mat=M["lacquer_red"])
    make_cylinder("NoteStem1", (-0.24, 0, 0.12), radius=0.085, depth=1.30, mat=M["brass"], bevel=0.02)
    make_cylinder("NoteStem2", (0.64, 0, 0.28), radius=0.085, depth=1.30, mat=M["brass"], bevel=0.02)
    make_bezier_tube("NoteBeam", [(-0.24, 0, 0.74), (0.64, 0, 0.90)], bevel_depth=0.11, mat=M["brass"])
    render_to(s, "ico-music.png")

    # 18. NEW: Keepsake Archive Folio Icon (Walnut spine + Archival Linen folder + Brass clasp)
    s, M = new_icon_scene()
    make_rounded_box("FolioBack", (0, 0.08, 0), size=(1.62, 0.22, 1.38), bevel=0.05, rotation=(0.08, -0.1, 0.08), mat=M["walnut"])
    make_rounded_box("FolioPages", (0.04, -0.04, 0.02), size=(1.46, 0.16, 1.24), bevel=0.03, rotation=(0.08, -0.1, 0.08), mat=M["linen"])
    make_rounded_box("FolioCover", (0.06, -0.16, -0.02), size=(1.54, 0.12, 1.28), bevel=0.05, rotation=(0.08, -0.1, 0.08), mat=M["spruce"])
    make_rounded_box("FolioLabel", (0.08, -0.24, 0.14), size=(0.76, 0.04, 0.34), bevel=0.02, rotation=(0.08, -0.1, 0.08), mat=M["brass"])
    render_to(s, "ico-history.png")

    # 19. NEW: Virtual Studio Viewfinder Reticle Icon (Brushed Brass corners + Crimson center dot)
    s, M = new_icon_scene(cam_loc=(0, -4.3, 0.16), target=(0, 0, 0))
    make_rounded_box("VfFrame", (0, 0.1, 0), size=(1.68, 0.18, 1.28), bevel=0.05, mat=M["charcoal"])
    make_rounded_box("VfGlass", (0, -0.02, 0), size=(1.38, 0.08, 0.98), bevel=0.03, mat=M["silver_photo"])
    make_torus("VfRing", (0, -0.10, 0), major_r=0.34, minor_r=0.045, rotation=(math.pi / 2, 0, 0), mat=M["brass"])
    make_sphere("VfDot", (0, -0.12, 0), radius=0.11, mat=M["lacquer_red"])
    render_to(s, "ico-virtual-cam.png")


if __name__ == "__main__":
    render_all_icons()
