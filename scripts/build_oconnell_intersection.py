"""Build the iconic Dublin O'Connell Street / GPO (An Post) perpendicular Luas intersection in Blender!
Exports: assets/models/oconnell_intersection.glb

Coordinate alignment (Blender -> glTF Y-up):
- Blender X = Three.js X (perpendicular street runs along X from -70 to +70)
- Blender Y = Three.js -Z (so Three.js z = +3.4 is Blender y = -3.4!)
- Luas tracks sit at Blender y = -2.68 and y = -4.12 (Three.js z = +2.68 and +4.12)
- Open tramway corridor spans Blender y = -9.5 to +2.8 (Three.js z = +9.5 to -2.8) — ZERO clipping!
- GPO (An Post) grand neoclassical granite portico sits across the far side at Blender y = -11.5 (Three.js z = +11.5),
  PLUS flanking O'Connell St buildings at x = +/-28, plus Luas stop shelter, An Post green postbox,
  ornate O'Connell St double lamps, bollards & granite kerbs!
"""
import os
import math
import bpy

ROOT = r"C:\Users\user\.gemini\antigravity\scratch\henry-street-dash"
OUT_PATH = os.path.join(ROOT, "assets", "models", "oconnell_intersection.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, rough=0.6, metal=0.0, emit=None, emit_str=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*color, 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit and emit_str > 0 and "Emission Color" in b.inputs:
        b.inputs["Emission Color"].default_value = (*emit, 1.0)
        b.inputs["Emission Strength"].default_value = emit_str
    return m


def add_box(name, loc, scale, mat, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = o.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    o.data.materials.append(mat)
    return o


def add_cyl(name, loc, r, h, mat, rot=(0, 0, 0), verts=18):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


def add_cone(name, loc, r1, r2, h, mat, rot=(0, 0, 0), verts=16):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return o


# Materials
m_granite = make_mat("GPO_Granite", (0.64, 0.62, 0.58), rough=0.62)
m_granite_lt = make_mat("GPO_PortlandStone", (0.76, 0.74, 0.69), rough=0.55)
m_paving = make_mat("OConnell_WetPaving", (0.28, 0.30, 0.33), rough=0.22, metal=0.12)
m_kerb = make_mat("Dublin_Kerb", (0.50, 0.51, 0.53), rough=0.40)
m_rail = make_mat("Luas_SteelRail", (0.82, 0.85, 0.88), rough=0.18, metal=0.95)
m_iron = make_mat("Dublin_CastIron", (0.05, 0.06, 0.07), rough=0.30, metal=0.90)
m_anpost_green = make_mat("AnPost_Green", (0.02, 0.36, 0.16), rough=0.32, metal=0.15)
m_anpost_gold = make_mat("AnPost_Gold", (0.95, 0.78, 0.22), rough=0.25, metal=0.85, emit=(0.95, 0.78, 0.22), emit_str=1.2)
m_warm_win = make_mat("GPO_WarmWindow", (1.0, 0.84, 0.50), rough=0.10, emit=(1.0, 0.82, 0.45), emit_str=2.6)
m_glass = make_mat("Shelter_Glass", (0.45, 0.62, 0.75), rough=0.08, metal=0.25)
m_luas_purple = make_mat("Luas_StopPurple", (0.30, 0.10, 0.46), rough=0.32, metal=0.2)
m_led = make_mat("Luas_LED", (1.0, 0.62, 0.08), rough=0.1, emit=(1.0, 0.58, 0.06), emit_str=6.0)
m_lantern = make_mat("OConnell_Lantern", (1.0, 0.86, 0.52), rough=0.1, emit=(1.0, 0.84, 0.48), emit_str=12.0)
m_yellow = make_mat("Hazard_Yellow", (0.85, 0.65, 0.08), rough=0.65)
m_brick = make_mat("Dublin_Brick", (0.42, 0.16, 0.12), rough=0.78)
m_flag_g = make_mat("Flag_Green", (0.06, 0.52, 0.22), rough=0.7)
m_flag_w = make_mat("Flag_White", (0.95, 0.95, 0.96), rough=0.7)
m_flag_o = make_mat("Flag_Orange", (0.94, 0.44, 0.08), rough=0.7)

# 1. WIDE PERPENDICULAR O'CONNELL ST PAVING + GRANITE TRAMWAY BED + STEEL RAILS
# Centered at Blender y = -3.4 (Three.js z = +3.4), width 13.0m along Y, length 110m along X
add_box("OConnell_RoadBed", (0, -3.4, -0.04), (110.0, 13.0, 0.10), m_paving)
# Raised granite sidewalks on both sides of the Luas tramway
add_box("NorthSidewalk_Left", (-31.0, 2.2, 0.06), (48.0, 2.2, 0.14), m_kerb, bevel=0.02)
add_box("NorthSidewalk_Right", (31.0, 2.2, 0.06), (48.0, 2.2, 0.14), m_kerb, bevel=0.02)
add_box("SouthSidewalk_GPO", (0.0, -9.2, 0.06), (110.0, 3.2, 0.14), m_kerb, bevel=0.02)

# Gleaming steel Luas tracks embedded in the granite street (Blender y = -2.68 and -4.12)
for ry in (-2.68, -4.12):
    add_box(f"LuasRail_{ry}", (0, ry, 0.025), (110.0, 0.09, 0.04), m_rail)
# Yellow tactile crossing edge right where Henry Street opens onto the tramway
add_box("CrossingStrip", (0, -1.35, 0.015), (14.0, 0.36, 0.02), m_yellow)

# 2. ICONIC LUAS STOP SHELTER & REAL-TIME ARRIVAL BOARD (Left-front of crossing at x=-9.5, y=-0.9)
add_box("LuasShelter_Roof", (-10.2, -0.8, 2.85), (4.6, 1.8, 0.14), m_luas_purple, bevel=0.03)
add_box("LuasShelter_BackGlass", (-10.2, -0.05, 1.45), (4.2, 0.08, 2.5), m_glass)
for px in (-12.2, -10.2, -8.2):
    add_cyl(f"ShelterPost_{px}", (px, -0.05, 1.45), 0.06, 2.8, m_iron, verts=10)
add_box("LuasShelter_Bench", (-10.2, -0.45, 0.48), (3.4, 0.48, 0.10), m_iron, bevel=0.02)
# Glowing purple/amber Luas Real-Time Signpost on the right corner (x=+8.8, y=-1.1)
add_cyl("LuasTotem_Pole", (8.8, -1.1, 1.9), 0.09, 3.8, m_luas_purple, verts=12)
add_box("LuasTotem_Display", (8.8, -1.1, 3.35), (1.35, 0.24, 0.62), m_iron, bevel=0.03)
add_box("LuasTotem_LED", (8.8, -1.23, 3.35), (1.18, 0.04, 0.36), m_led)

# 3. CLASSIC IRISH GREEN AN POST POSTBOX (right beside the Henry St corner!)
add_cyl("AnPostBox_Body", (7.4, -0.6, 0.65), 0.24, 1.30, m_anpost_green, verts=18)
add_cone("AnPostBox_Cap", (7.4, -0.6, 1.38), 0.28, 0.06, 0.22, m_anpost_green, verts=18)
add_box("AnPostBox_Slot", (7.4, -0.84, 1.05), (0.24, 0.04, 0.06), m_anpost_gold, bevel=0.01)

# 4. GRAND GPO (AN POST) NEOCLASSICAL BUILDING ON THE FAR SIDE OF THE PERPENDICULAR STREET
# Positioned cleanly at Blender y = -16.5 (facing +Y toward Henry St) AND flanking O'Connell St facades
# at x = +/-19, y = +1.8 (outside Henry Street's 14m corridor, framing the crossing!)
def build_gpo_wing(cx, cy, rot_z=0.0, label="GPO"):
    # Grand granite main block (28m wide x 14m tall)
    add_box(f"{label}_Body", (cx, cy, 7.0), (28.0, 7.0, 14.0), m_granite, bevel=0.06)
    # Classical cornice & entablature
    add_box(f"{label}_Entablature", (cx, cy + 3.6, 12.6), (28.4, 1.4, 1.2), m_granite_lt, bevel=0.05)
    add_box(f"{label}_Balustrade", (cx, cy + 3.4, 14.4), (28.0, 0.6, 1.0), m_granite_lt, bevel=0.03)
    # Iconic 6-column Ionic Portico projecting forward (+Y)
    add_box(f"{label}_PorticoRoof", (cx, cy + 5.2, 11.4), (16.2, 3.8, 1.1), m_granite_lt, bevel=0.05)
    # Triangular classical pediment above the 6 columns!
    add_box(f"{label}_PedimentL", (cx - 4.0, cy + 5.3, 12.8), (8.6, 3.6, 0.55), m_granite_lt, rot=(0, -0.26, 0), bevel=0.04)
    add_box(f"{label}_PedimentR", (cx + 4.0, cy + 5.3, 12.8), (8.6, 3.6, 0.55), m_granite_lt, rot=(0, 0.26, 0), bevel=0.04)
    for col_x in (-6.6, -4.0, -1.4, 1.4, 4.0, 6.6):
        add_cyl(f"{label}_Col_{col_x}", (cx + col_x, cy + 6.5, 5.6), 0.44, 10.6, m_granite_lt, verts=18)
        add_box(f"{label}_ColBase_{col_x}", (cx + col_x, cy + 6.5, 0.35), (1.15, 1.15, 0.7), m_granite, bevel=0.04)
        add_box(f"{label}_ColCap_{col_x}", (cx + col_x, cy + 6.5, 10.85), (1.18, 1.18, 0.45), m_granite_lt, bevel=0.04)

    # An Post green & gold glowing fascia sign right under the portico!
    add_box(f"{label}_AnPostFascia", (cx, cy + 3.62, 4.3), (12.0, 0.28, 1.05), m_anpost_green, bevel=0.03)
    add_box(f"{label}_AnPostTrim", (cx, cy + 3.78, 4.3), (11.2, 0.06, 0.14), m_anpost_gold)

    # Warm glowing classical arched windows across 2 storeys
    for wz in (2.2, 7.6):
        for wx in (-10.5, -7.2, -3.6, 0.0, 3.6, 7.2, 10.5):
            add_box(f"{label}_Win_{wz}_{wx}", (cx + wx, cy + 3.52, wz), (1.75, 0.18, 2.85), m_warm_win)
            add_box(f"{label}_WinSill_{wz}_{wx}", (cx + wx, cy + 3.66, wz - 1.5), (2.05, 0.36, 0.20), m_granite_lt, bevel=0.02)

    # Irish Tricolour flag flying proudly on the GPO roof!
    add_cyl(f"{label}_Flagpole", (cx, cy + 4.5, 17.5), 0.06, 6.8, m_granite_lt, verts=10)
    add_box(f"{label}_FlagG", (cx + 0.55, cy + 4.5, 20.1), (0.95, 0.05, 1.35), m_flag_g)
    add_box(f"{label}_FlagW", (cx + 1.50, cy + 4.5, 20.1), (0.95, 0.05, 1.35), m_flag_w)
    add_box(f"{label}_FlagO", (cx + 2.45, cy + 4.5, 20.1), (0.95, 0.05, 1.35), m_flag_o)


# Place the GPO (An Post) proudly on the right corner of O'Connell St so the camera sees it immediately
# as the Luas arrives from the right (x = +22, y = +6.5 -> facing -Y across the Luas tracks!)
# Plus Georgian Dublin buildings on the left wing (x = -22, y = +6.5 -> facing -Y across the Luas tracks!)
# Notice y = +6.5 with depth 7m puts their front face at y = +3.0 (Three.js z = -3.0) — flush with Henry St corners!
def build_flanking_gpo_right():
    # Grand An Post GPO corner right where the Luas enters from the right!
    cx, cy = 22.0, 6.8
    add_box("GPO_Right_Body", (cx, cy, 7.2), (24.0, 7.0, 14.4), m_granite, bevel=0.06)
    add_box("GPO_Right_Cornice", (cx, cy - 3.6, 13.0), (24.5, 1.2, 0.9), m_granite_lt, bevel=0.04)
    # 5 Ionic granite columns facing -Y (directly toward the camera & Luas tracks!)
    for col_x in (-8.0, -4.0, 0.0, 4.0, 8.0):
        add_cyl(f"GPO_Col_{col_x}", (cx + col_x, cy - 4.3, 5.6), 0.42, 10.8, m_granite_lt, verts=18)
        add_box(f"GPO_ColBase_{col_x}", (cx + col_x, cy - 4.3, 0.35), (1.1, 1.1, 0.7), m_granite, bevel=0.03)
    add_box("GPO_PorticoEntab", (cx, cy - 4.2, 11.4), (19.0, 2.4, 1.1), m_granite_lt, bevel=0.04)
    add_box("GPO_PedimentL", (cx - 4.5, cy - 4.3, 12.6), (9.6, 2.2, 0.5), m_granite_lt, rot=(0, 0.22, 0), bevel=0.03)
    add_box("GPO_PedimentR", (cx + 4.5, cy - 4.3, 12.6), (9.6, 2.2, 0.5), m_granite_lt, rot=(0, -0.22, 0), bevel=0.03)
    # Glowing An Post Green & Gold fascia
    add_box("AnPost_Sign", (cx, cy - 3.62, 4.1), (11.5, 0.28, 1.0), m_anpost_green, bevel=0.03)
    add_box("AnPost_GoldBar", (cx, cy - 3.78, 4.1), (10.6, 0.06, 0.14), m_anpost_gold)
    for wz in (2.0, 7.6):
        for wx in (-9.2, -5.8, -2.0, 2.0, 5.8, 9.2):
            add_box(f"GPO_RWin_{wz}_{wx}", (cx + wx, cy - 3.52, wz), (1.65, 0.16, 2.7), m_warm_win)
    # Irish Tricolour on GPO roof
    add_cyl("GPO_Flagpole", (cx, cy - 3.8, 16.8), 0.06, 5.6, m_granite_lt, verts=10)
    add_box("GPO_FlagG", (cx - 2.3, cy - 3.8, 18.8), (0.9, 0.05, 1.3), m_flag_g)
    add_box("GPO_FlagW", (cx - 1.4, cy - 3.8, 18.8), (0.9, 0.05, 1.3), m_flag_w)
    add_box("GPO_FlagO", (cx - 0.5, cy - 3.8, 18.8), (0.9, 0.05, 1.3), m_flag_o)


def build_flanking_georgian_left():
    # Classic red-brick Georgian O'Connell St corner on the left where the Luas exits!
    cx, cy = -22.0, 6.8
    add_box("OConnell_Left_Body", (cx, cy, 6.8), (24.0, 7.0, 13.6), m_brick, bevel=0.05)
    add_box("OConnell_Left_Cornice", (cx, cy - 3.6, 13.2), (24.4, 1.0, 0.6), m_granite_lt, bevel=0.04)
    add_box("OConnell_Left_Base", (cx, cy - 3.55, 2.0), (24.1, 0.3, 4.0), m_granite, bevel=0.03)
    for wz in (2.0, 6.4, 10.2):
        for wx in (-9.0, -5.4, -1.8, 1.8, 5.4, 9.0):
            add_box(f"OL_Win_{wz}_{wx}", (cx + wx, cy - 3.54, wz), (1.55, 0.16, 2.2), m_warm_win)
            add_box(f"OL_Sill_{wz}_{wx}", (cx + wx, cy - 3.66, wz - 1.15), (1.8, 0.30, 0.16), m_granite_lt)


build_flanking_gpo_right()
build_flanking_georgian_left()

# 5. ICONIC DOUBLE-HEADED O'CONNELL STREET VICTORIAN LAMPPOSTS & BOLLARDS
for lx in (-16.0, -7.8, 7.8, 16.0):
    ly = -0.7
    add_cyl(f"OCLamp_Base_{lx}", (lx, ly, 0.5), 0.20, 1.0, m_iron, verts=12)
    add_cyl(f"OCLamp_Pole_{lx}", (lx, ly, 3.0), 0.08, 5.0, m_iron, verts=12)
    add_box(f"OCLamp_Crossbar_{lx}", (lx, ly, 5.4), (1.35, 0.10, 0.10), m_iron, bevel=0.02)
    for ox in (-0.62, 0.62):
        add_cone(f"OCLamp_Globe_{lx}_{ox}", (lx + ox, ly, 5.72), 0.15, 0.25, 0.55, m_lantern, verts=8)
        add_cone(f"OCLamp_Cap_{lx}_{ox}", (lx + ox, ly, 6.08), 0.28, 0.03, 0.22, m_iron, verts=8)

# Black cast-iron Dublin bollards along the Luas crossing edge
for bx in (-13.5, -11.5, -6.2, 6.2, 11.5, 13.5):
    add_cyl(f"OCBollard_{bx}", (bx, -1.0, 0.46), 0.09, 0.92, m_iron, verts=12)

bpy.ops.export_scene.gltf(
    filepath=OUT_PATH,
    export_format="GLB",
    use_selection=False,
    export_apply=True,
    export_materials="EXPORT",
)
print("Exported O'Connell St & GPO intersection:", OUT_PATH, flush=True)
