"""
Blender 5.3 Master Render Runner — renders all 3D assets cleanly in one go,
or individual suites via CLI args (mascots | props | icons | og).
"""

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

import render_mascots
import render_props
import render_icons

targets = set(sys.argv[sys.argv.index("--") + 1 :]) if "--" in sys.argv else {"mascots", "props", "icons"}

if "mascots" in targets:
    render_mascots.render_mascot_moods()
    render_mascots.render_brand_logo_and_app_icons()

if "props" in targets:
    render_props.render_mistletoe()
    render_props.render_3d_paper_hearts()
    if "allprops" in targets:
        render_props.render_articulated_gift_box()
        render_props.render_countdown_baubles()
        render_props.render_ribbon_bow()

if "icons" in targets:
    render_icons.render_all_icons()

print("[blender-studio] All requested 3D renders complete!")
