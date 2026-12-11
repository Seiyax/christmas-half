# other half — Brand & Design Specification

## Design Read & Calibration
- **Artifact**: Full-fledged B&W analog Christmas photo-booth web application for two across distance
- **Visual Language**: Monocle Magazine Editorial × Scandinavian Analog Darkroom Print Atelier (warm archival cream paper, charcoal ink, single holiday lacquer red signal, dark Nordic spruce, hairline rules, zero cardification)
- **Anchor Recipe**: `.agents/skills/web-design-engineer/references/style-recipes/monocle-magazine.md` (adapted with purposeful darkroom mechanical motion and tactile Blender 3D heirloom figurines)
- **Five Dials**: Visual Variance `8` · Motion Intensity `8` · Information Density `5` · Asset Dependence `9` · Brand Fidelity `9`

## Color System (Restricted Editorial Palette)
| Role | Token | Hex | Usage |
|---|---|---|---|
| Ground (Archival Paper) | `--paper-ground` | `#F2EFE7` | Primary app canvas & breathing room |
| Recessed Paper | `--paper-inset` | `#E8E3D7` | Subtle input & secondary rail wells |
| Print Stock | `--paper-bright` | `#FAF8F2` | Physical B&W strip & QR gift pass card |
| Charcoal Ink | `--ink` | `#1A1918` | Primary typography & active states |
| Secondary Ink | `--ink-soft` | `#66625B` | Descriptions, metadata, upcoming lyrics |
| Hairline Rule | `--rule` | `#CFC9BA` | 1px architectural dividers replacing card borders |
| Holiday Lacquer Red | `--accent-red` | `#B82924` | Primary action, active lyric highlight, heart seam |
| Nordic Spruce | `--accent-spruce` | `#1E3F32` | Secondary action, QR data dots, ready status |
| Antique Brass | `--accent-brass` | `#B89347` | Subtle foil lines, 3D clasps, star accents |

## Typography
- **Display Serif**: `Cormorant Garamond` (500, 600, 700, Italic) — headlines, kinetic lyrics, strip print inscriptions
- **UI Sans**: `DM Sans` (400, 500, 600) — app navigation, buttons, labels, body copy
- **Technical Mono**: `IBM Plex Mono` (400, 500) — tabular frame counters (`01 / 04`), ISO film specs (`B&W 400`), timestamps

## Radius & Elevation Grammar
- **Editorial UI Chrome & Panels**: `2px` sharp architectural edges, `1px solid var(--rule)` hairlines, zero drop shadows (zero rounded-card AI slop).
- **Physical Studio Objects**: Real directional shadows (`0 26px 56px rgba(26, 25, 24, 0.16)`) reserved strictly for the darkroom booth cabinet, printed B&W strip, Christmas QR Gift Pass, and Blender 3D heirloom figurines.

## Blender 5.3 Cycles 3D Asset Manifest (`assets/img/3d/`)
- **Mascots ("Nori & Kip" — Matte-Bisque Ceramic Winter Fox & Turned-Beechwood Nordic Bear with miniature rangefinder camera)**:
  - `mascot-wave.png`, `mascot-peek.png`, `mascot-cheer.png`, `mascot-sleepy.png`, `mascot-sad.png`
- **Brand Mark & PWA Icons**:
  - `brand-logo.png`, `../icon-512.png`, `../icon-192.png`, `../og-card.png`
- **Physical Booth Props**:
  - `mistletoe.png`, `ribbon-bow.png`, `gift-base.png`, `gift-lid.png`, `heart-left.png`, `heart-right.png`, `heart-full.png`, `bauble-3.png`, `bauble-2.png`, `bauble-1.png`
- **Analog Studio Icons**:
  - `ico-camera.png`, `ico-virtual-cam.png`, `ico-history.png`, `ico-qr.png`, `ico-download.png`, `ico-share.png`, `ico-music.png`, `ico-gift.png`, `ico-bell.png`, `ico-bell-mute.png`, `ico-strip.png`, `ico-grid.png`, `ico-sparkle.png`, `ico-pen.png`, `ico-film-bw.png`, `ico-film-snowy.png`, `ico-theme-holly.png`, `ico-theme-candy.png`, `ico-theme-ginger.png`
