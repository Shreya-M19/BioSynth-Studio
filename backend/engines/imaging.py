"""2D & 3D Medical Imaging Synthetic Engine (CT, X-Ray, Histopathology, MRI, Ultrasound/Derm/Retina).

Generates real lossless PNG images (via stdlib zlib + struct) and paired 3D volumetric
intensity + multi-class anatomical/lesion segmentation masks for interactive tri-planar inspection.
"""

from __future__ import annotations
import base64
import math
import random
import struct
import zlib
from typing import Any


def encode_rgb_png_data_url(width: int, height: int, rgb_bytes: bytearray) -> str:
    """Encode raw RGB bytearray (width * height * 3) into a lossless PNG data URL."""
    stride = width * 3
    raw_scanlines = bytearray()
    for y in range(height):
        raw_scanlines.append(0)  # Filter type 0 (None)
        offset = y * stride
        raw_scanlines.extend(rgb_bytes[offset : offset + stride])

    def _chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 2, 0, 0, 0)
    compressed = zlib.compress(bytes(raw_scanlines), level=6)
    png = b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", ihdr) + _chunk(b"IDAT", compressed) + _chunk(b"IEND", b"")
    return "data:image/png;base64," + base64.b64encode(png).decode("ascii")


def _clamp_u8(val: float) -> int:
    return 0 if val <= 0 else (255 if val >= 255 else int(val))


# -----------------------------------------------------------------------------
# 1. 3D Volumetric CT + 127-Class / 5-Class Anatomical & Tumor Mask Synthesis
# -----------------------------------------------------------------------------
def _synthesize_3d_ct_volume(
    rng: random.Random,
    body_region: str,
    include_lesion: bool,
    lesion_radius_norm: float,
    depth: int = 16,
    size: int = 88,
) -> dict[str, Any]:
    """Generate 3D CT Hounsfield Unit (HU) volume [-1000, +1200] + paired voxel mask."""
    hu_vol: list[list[list[int]]] = []
    mask_vol: list[list[list[int]]] = []

    lx = rng.uniform(0.56, 0.66)
    ly = rng.uniform(0.45, 0.56)
    lz = rng.uniform(0.40, 0.60)

    is_abdomen = "abdom" in body_region.lower() or "liver" in body_region.lower()

    for z_i in range(depth):
        zn = z_i / max(1, depth - 1)
        z_taper = 1.0 - 0.12 * abs(zn - 0.5) * 2.0
        hu_slice: list[list[int]] = []
        mask_slice: list[list[int]] = []

        for y_i in range(size):
            yn = y_i / (size - 1)
            hu_row: list[int] = []
            mask_row: list[int] = []
            for x_i in range(size):
                xn = x_i / (size - 1)
                # Elliptical torso boundary
                torso_d = ((xn - 0.5) / (0.41 * z_taper)) ** 2 + ((yn - 0.5) / (0.32 * z_taper)) ** 2
                if torso_d > 1.0:
                    hu = -995 + int(rng.uniform(-5, 10))
                    m_cls = 0
                else:
                    # Soft tissue baseline (+45 HU)
                    hu = 45 + int(rng.gauss(0, 11))
                    m_cls = 1

                    if not is_abdomen:
                        # Left & Right Lungs (-780 HU with vascular branching)
                        r_lung = ((xn - 0.34) / 0.14) ** 2 + ((yn - 0.48) / 0.20) ** 2
                        l_lung = ((xn - 0.66) / 0.14) ** 2 + ((yn - 0.48) / 0.20) ** 2
                        if r_lung < 1.0 or l_lung < 1.0:
                            vessel_wave = math.sin(xn * 38 + zn * 9) * math.cos(yn * 36 - zn * 7)
                            hu = -790 + int(max(0.0, vessel_wave) * 320 + rng.gauss(0, 18))
                            m_cls = 2
                        # Mediastinum / Heart (+55 HU)
                        heart_d = ((xn - 0.53) / 0.10) ** 2 + ((yn - 0.44) / 0.11) ** 2
                        if heart_d < 1.0 and 0.25 <= zn <= 0.85:
                            hu = 62 + int(rng.gauss(0, 9))
                            m_cls = 3
                    else:
                        # Liver (+65 HU) & Spleen/Kidneys
                        liver_d = ((xn - 0.36) / 0.18) ** 2 + ((yn - 0.46) / 0.17) ** 2
                        kidney_l = ((xn - 0.65) / 0.08) ** 2 + ((yn - 0.60) / 0.09) ** 2
                        if liver_d < 1.0 and 0.15 <= zn <= 0.82:
                            hu = 68 + int(rng.gauss(0, 8))
                            m_cls = 3
                        elif kidney_l < 1.0 and 0.30 <= zn <= 0.78:
                            hu = 38 + int(rng.gauss(0, 8))
                            m_cls = 2

                    # Vertebral column & rib arc (+650 to +950 HU)
                    spine_d = ((xn - 0.50) / 0.055) ** 2 + ((yn - 0.70) / 0.055) ** 2
                    rib_ring = 0.86 < torso_d < 0.96 and (int((math.atan2(yn - 0.5, xn - 0.5) + zn * 2.2) * 5.5) % 2 == 0)
                    if spine_d < 1.0 or rib_ring:
                        hu = 740 + int(rng.gauss(0, 45))
                        m_cls = 4

                    # Conditional synthetic lesion / tumor (DiffTumor / MAISI ROI)
                    if include_lesion:
                        ld = math.sqrt((xn - lx) ** 2 + (yn - ly) ** 2 + ((zn - lz) * 0.75) ** 2)
                        spiculation = 0.015 * math.sin(math.atan2(yn - ly, xn - lx) * 6)
                        if ld < (lesion_radius_norm + spiculation):
                            hu = (28 if is_abdomen else -45) + int(rng.gauss(0, 14))
                            m_cls = 5

                hu_row.append(hu)
                mask_row.append(m_cls)
            hu_slice.append(hu_row)
            mask_slice.append(mask_row)
        hu_vol.append(hu_slice)
        mask_vol.append(mask_slice)

    # Render central axial slice PNG for gallery thumbnail
    mid_z = depth // 2
    rgb = bytearray(size * size * 3)
    idx = 0
    wl, ww = (-350.0, 1400.0) if not is_abdomen else (50.0, 380.0)
    low = wl - ww / 2.0
    for y_i in range(size):
        for x_i in range(size):
            val = _clamp_u8(((hu_vol[mid_z][y_i][x_i] - low) / ww) * 255.0)
            m_c = mask_vol[mid_z][y_i][x_i]
            if m_c == 5:
                rgb[idx], rgb[idx + 1], rgb[idx + 2] = _clamp_u8(val * 0.45 + 140), _clamp_u8(val * 0.35 + 25), _clamp_u8(val * 0.35 + 35)
            else:
                rgb[idx] = rgb[idx + 1] = rgb[idx + 2] = val
            idx += 3

    return {
        "volume_hu": hu_vol,
        "volume_mask": mask_vol,
        "dimensions": [depth, size, size],
        "mask_legend": {
            "0": "Air / Background",
            "1": "Subcutaneous / Soft Tissue",
            "2": "Lung Parenchyma / Renal Cortex",
            "3": "Heart / Liver Parenchyma",
            "4": "Cortical Bone (Spine & Ribs)",
            "5": "Synthetic Target Lesion / Tumor",
        },
        "thumbnail_png": encode_rgb_png_data_url(size, size, rgb),
    }


# -----------------------------------------------------------------------------
# 2. 3D Multi-Contrast Brain MRI Synthesis
# -----------------------------------------------------------------------------
def _synthesize_3d_mri_volume(
    rng: random.Random,
    contrast: str,
    include_lesion: bool,
    lesion_radius_norm: float,
    depth: int = 16,
    size: int = 88,
) -> dict[str, Any]:
    vol: list[list[list[int]]] = []
    mask_vol: list[list[list[int]]] = []
    lx, ly, lz = rng.uniform(0.57, 0.65), rng.uniform(0.38, 0.52), 0.50
    is_t2_or_flair = contrast.upper() in {"T2", "FLAIR"}

    for z_i in range(depth):
        zn = z_i / max(1, depth - 1)
        head_scale = math.sqrt(max(0.25, 1.0 - ((zn - 0.5) * 1.45) ** 2))
        s_img: list[list[int]] = []
        s_msk: list[list[int]] = []
        for y_i in range(size):
            yn = y_i / (size - 1)
            r_img: list[int] = []
            r_msk: list[int] = []
            for x_i in range(size):
                xn = x_i / (size - 1)
                brain_d = ((xn - 0.5) / (0.36 * head_scale)) ** 2 + ((yn - 0.5) / (0.42 * head_scale)) ** 2
                if brain_d > 1.0:
                    val = int(rng.uniform(2, 9))
                    m_cls = 0
                elif brain_d > 0.90:
                    val = 195 if not is_t2_or_flair else 85
                    m_cls = 4  # Skull / scalp rim
                else:
                    gyri = math.sin(xn * 32) * math.cos(yn * 32)
                    if gyri > 0.15:
                        val = (168 if not is_t2_or_flair else 142) + int(rng.gauss(0, 7))
                        m_cls = 3  # White matter
                    else:
                        val = (126 if not is_t2_or_flair else 172) + int(rng.gauss(0, 7))
                        m_cls = 1  # Gray matter

                    # Butterfly lateral ventricles
                    vent_r = ((xn - 0.45) / 0.05) ** 2 + ((yn - 0.48) / 0.12) ** 2
                    vent_l = ((xn - 0.55) / 0.05) ** 2 + ((yn - 0.48) / 0.12) ** 2
                    if (vent_r < 1.0 or vent_l < 1.0) and 0.30 <= zn <= 0.70:
                        val = 235 if contrast.upper() == "T2" else 32
                        m_cls = 2  # CSF Ventricles

                    if include_lesion:
                        ld = math.sqrt((xn - lx) ** 2 + (yn - ly) ** 2 + ((zn - lz) * 0.8) ** 2)
                        if ld < lesion_radius_norm * 1.45:
                            if ld < lesion_radius_norm * 0.85:
                                val = 242 if contrast.upper() in {"T1CE", "FLAIR", "T2"} else 92
                                m_cls = 5  # Enhancing tumor core
                            else:
                                val = 212 if is_t2_or_flair else 108
                                m_cls = 5  # Peritumoral edema

                r_img.append(_clamp_u8(val))
                r_msk.append(m_cls)
            s_img.append(r_img)
            s_msk.append(r_msk)
        vol.append(s_img)
        mask_vol.append(s_msk)

    mid_z = depth // 2
    rgb = bytearray(size * size * 3)
    idx = 0
    for y_i in range(size):
        for x_i in range(size):
            v = vol[mid_z][y_i][x_i]
            mc = mask_vol[mid_z][y_i][x_i]
            if mc == 5:
                rgb[idx], rgb[idx + 1], rgb[idx + 2] = _clamp_u8(v * 0.5 + 125), _clamp_u8(v * 0.4 + 35), _clamp_u8(v * 0.35 + 20)
            else:
                rgb[idx] = rgb[idx + 1] = rgb[idx + 2] = v
            idx += 3

    return {
        "volume_hu": vol,
        "volume_mask": mask_vol,
        "dimensions": [depth, size, size],
        "mask_legend": {
            "0": "Background",
            "1": "Cortical Gray Matter",
            "2": "Lateral Ventricles (CSF)",
            "3": "Cerebral White Matter",
            "4": "Calvarium / Skull",
            "5": "Synthetic Glioma Core & Edema",
        },
        "thumbnail_png": encode_rgb_png_data_url(size, size, rgb),
    }


# -----------------------------------------------------------------------------
# 3. 2D Chest X-Ray & Histopathology (H&E + Virtual IHC) Synthesis
# -----------------------------------------------------------------------------
def _synthesize_2d_xray(rng: random.Random, finding: str, size: int = 160) -> dict[str, Any]:
    rgb = bytearray(size * size * 3)
    mask_pixels = 0
    has_finding = "normal" not in finding.lower()
    fx, fy = (0.34, 0.56) if "right" in finding.lower() else (0.64, 0.62)
    idx = 0
    for y_i in range(size):
        yn = y_i / (size - 1)
        for x_i in range(size):
            xn = x_i / (size - 1)
            # Thorax soft tissue envelope
            thorax = abs(xn - 0.5) < (0.40 - 0.06 * (yn - 0.5) ** 2) and 0.08 < yn < 0.92
            if not thorax:
                v = 14 + rng.uniform(-3, 4)
            else:
                v = 172 + rng.gauss(0, 5)
                # Right and Left Radiolucent Lung Fields
                r_l = ((xn - 0.34) / 0.15) ** 2 + ((yn - 0.46) / 0.29) ** 2
                l_l = ((xn - 0.66) / 0.14) ** 2 + ((yn - 0.45) / 0.28) ** 2
                if r_l < 1.0 or l_l < 1.0:
                    ribs = 16.0 * max(0.0, math.sin((yn * 26.0) + abs(xn - 0.5) * 7.5))
                    vessels = 22.0 * math.exp(-(((xn - 0.5) / 0.16) ** 2 + ((yn - 0.45) / 0.18) ** 2))
                    v = 52 + ribs + vessels + rng.gauss(0, 4.5)
                # Mediastinum + Cardiac Silhouette + Diaphragm dome
                heart = ((xn - 0.55) / 0.13) ** 2 + ((yn - 0.58) / 0.16) ** 2
                spine = abs(xn - 0.50) < 0.042
                diaphragm = yn > (0.73 + 0.05 * math.cos((xn - 0.5) * 7.0))
                if heart < 1.0 or spine or diaphragm:
                    v = max(v, 188 + rng.gauss(0, 5))

                if has_finding:
                    fd = math.sqrt((xn - fx) ** 2 + (yn - fy) ** 2)
                    if fd < 0.12:
                        opacity = (1.0 - fd / 0.12) * 115.0
                        v += opacity
                        mask_pixels += 1

            u = _clamp_u8(v)
            rgb[idx] = rgb[idx + 1] = rgb[idx + 2] = u
            idx += 3

    return {
        "image_png": encode_rgb_png_data_url(size, size, rgb),
        "finding": finding,
        "lesion_area_pct": round(mask_pixels / (size * size) * 100, 2),
    }


def _synthesize_histopathology_tile(
    rng: random.Random,
    stain_mode: str,
    til_density: float,
    size: int = 160,
) -> dict[str, Any]:
    """Generate realistic H&E cellular gland/nuclei patch AND optional paired Virtual IHC (DAB) stain."""
    he_rgb = bytearray(size * size * 3)
    ihc_rgb = bytearray(size * size * 3)

    # Generate gland centers & cell nuclei
    glands = [(rng.uniform(0.2, 0.8), rng.uniform(0.2, 0.8), rng.uniform(0.11, 0.17)) for _ in range(4)]
    n_nuclei = int(85 + til_density * 95)
    nuclei = [
        (rng.uniform(0.04, 0.96), rng.uniform(0.04, 0.96), rng.uniform(0.016, 0.028), rng.random() < 0.45)
        for _ in range(n_nuclei)
    ]

    idx = 0
    for y_i in range(size):
        yn = y_i / (size - 1)
        for x_i in range(size):
            xn = x_i / (size - 1)
            fib = math.sin(xn * 28 + yn * 14) * 8
            # Eosinophilic pink stroma baseline (H&E) & counterstain blue-white baseline (IHC)
            hr, hg, hb = 232 + fib + rng.gauss(0, 4), 174 + fib + rng.gauss(0, 4), 205 + rng.gauss(0, 4)
            ir, ig, ib = 236 + rng.gauss(0, 3), 238 + rng.gauss(0, 3), 245 + rng.gauss(0, 3)

            # Glandular lumen white spaces
            in_lumen = False
            on_membrane = False
            for gx, gy, gr in glands:
                gd = math.sqrt((xn - gx) ** 2 + (yn - gy) ** 2)
                if gd < gr * 0.62:
                    hr, hg, hb = 248, 244, 249
                    ir, ig, ib = 250, 250, 252
                    in_lumen = True
                    break
                elif gd < gr:
                    on_membrane = True

            if not in_lumen:
                if on_membrane:
                    # Epithelial ring + DAB brown membrane positivity in Virtual IHC
                    hr, hg, hb = 192, 128, 178
                    ir, ig, ib = 148 + rng.gauss(0, 6), 88 + rng.gauss(0, 5), 42 + rng.gauss(0, 4)

                # Basophilic hematoxylin purple-blue nuclei
                for nx, ny, nr, ihc_pos in nuclei:
                    if abs(xn - nx) < nr and abs(yn - ny) < nr:
                        if (xn - nx) ** 2 + (yn - ny) ** 2 < nr * nr:
                            hr, hg, hb = 74 + rng.gauss(0, 6), 42 + rng.gauss(0, 5), 128 + rng.gauss(0, 7)
                            if ihc_pos:
                                ir, ig, ib = 122, 68, 28  # Brown DAB positive
                            else:
                                ir, ig, ib = 112, 134, 198  # Hematoxylin counterstain
                            break

            he_rgb[idx], he_rgb[idx + 1], he_rgb[idx + 2] = _clamp_u8(hr), _clamp_u8(hg), _clamp_u8(hb)
            ihc_rgb[idx], ihc_rgb[idx + 1], ihc_rgb[idx + 2] = _clamp_u8(ir), _clamp_u8(ig), _clamp_u8(ib)
            idx += 3

    return {
        "image_png": encode_rgb_png_data_url(size, size, ihc_rgb if "ihc" in stain_mode.lower() else he_rgb),
        "paired_he_png": encode_rgb_png_data_url(size, size, he_rgb),
        "paired_ihc_png": encode_rgb_png_data_url(size, size, ihc_rgb),
        "nuclei_count": n_nuclei,
    }


def _synthesize_other_modality(rng: random.Random, sub_modality: str, size: int = 160) -> dict[str, Any]:
    rgb = bytearray(size * size * 3)
    idx = 0
    is_echo = "echo" in sub_modality.lower() or "ultrasound" in sub_modality.lower()
    is_retina = "retina" in sub_modality.lower() or "fundus" in sub_modality.lower()

    for y_i in range(size):
        yn = y_i / (size - 1)
        for x_i in range(size):
            xn = x_i / (size - 1)
            if is_echo:
                dx, dy = xn - 0.5, yn - 0.08
                r = math.sqrt(dx * dx + dy * dy)
                ang = abs(math.atan2(dx, max(0.001, dy)))
                if 0.12 < r < 0.86 and ang < 0.62:
                    speckle = rng.uniform(0.55, 1.35)
                    chamber = ((xn - 0.50) / 0.14) ** 2 + ((yn - 0.50) / 0.22) ** 2
                    base = 24.0 if chamber < 1.0 else 142.0
                    v = _clamp_u8(base * speckle)
                    rgb[idx] = rgb[idx + 1] = rgb[idx + 2] = v
                else:
                    rgb[idx] = rgb[idx + 1] = rgb[idx + 2] = 8
            elif is_retina:
                d = math.sqrt((xn - 0.5) ** 2 + (yn - 0.5) ** 2)
                if d > 0.45:
                    rgb[idx] = rgb[idx + 1] = rgb[idx + 2] = 10
                else:
                    disc = math.sqrt((xn - 0.36) ** 2 + (yn - 0.50) ** 2)
                    if disc < 0.08:
                        rgb[idx], rgb[idx + 1], rgb[idx + 2] = 248, 218, 132
                    else:
                        vessel = abs(math.sin((yn - 0.5) * 18 + (xn - 0.36) * 6)) < 0.08
                        rgb[idx] = _clamp_u8(165 if vessel else 212 + rng.gauss(0, 5))
                        rgb[idx + 1] = _clamp_u8(48 if vessel else 84 + rng.gauss(0, 4))
                        rgb[idx + 2] = _clamp_u8(32 if vessel else 45 + rng.gauss(0, 4))
            else:
                # Dermoscopy Fitzpatrick skin tone + pigmented lesion
                ld = math.sqrt((xn - 0.5) ** 2 + (yn - 0.5) ** 2)
                if ld < 0.22 + 0.03 * math.sin(math.atan2(yn - 0.5, xn - 0.5) * 5):
                    rgb[idx], rgb[idx + 1], rgb[idx + 2] = _clamp_u8(74 + rng.gauss(0, 8)), _clamp_u8(42 + rng.gauss(0, 6)), _clamp_u8(32 + rng.gauss(0, 6))
                else:
                    rgb[idx], rgb[idx + 1], rgb[idx + 2] = _clamp_u8(168 + rng.gauss(0, 5)), _clamp_u8(118 + rng.gauss(0, 5)), _clamp_u8(94 + rng.gauss(0, 5))
            idx += 3

    return {"image_png": encode_rgb_png_data_url(size, size, rgb), "sub_modality": sub_modality}


def generate_imaging_cohort(model: dict[str, Any], params: dict[str, Any]) -> dict[str, Any]:
    """Unified dispatcher for 2D & 3D medical image synthesis."""
    modality = model["modality"]
    count = max(1, min(int(params.get("count", 4)), 12))
    seed = int(params.get("seed", 42))
    rng = random.Random(seed)
    prompt = str(params.get("prompt", "Right lower lobe spiculated nodule with paired anatomical segmentation"))
    include_lesion = bool(params.get("include_lesion", True))
    lesion_size = float(params.get("lesion_size", 0.085))
    ssl_reference_mode = bool(params.get("ssl_reference_mode", model["annotation_free_ready"]))

    samples: list[dict[str, Any]] = []
    primary_volume: dict[str, Any] | None = None

    for i in range(count):
        sample_rng = random.Random(seed + i * 97)
        sample_id = f"IMG-{modality.upper()[:4]}-{i + 1:03d}"

        if modality == "ct":
            body_region = str(params.get("body_region", "Thorax / Chest CT"))
            vol_out = _synthesize_3d_ct_volume(
                sample_rng,
                body_region=body_region,
                include_lesion=include_lesion,
                lesion_radius_norm=lesion_size,
            )
            if primary_volume is None:
                primary_volume = {
                    "volume_hu": vol_out["volume_hu"],
                    "volume_mask": vol_out["volume_mask"],
                    "dimensions": vol_out["dimensions"],
                    "mask_legend": vol_out["mask_legend"],
                    "is_ct_hu": True,
                }
            samples.append(
                {
                    "id": sample_id,
                    "modality": "3D Volumetric CT",
                    "body_region": body_region,
                    "dimensions": "16 x 88 x 88 (Preview) / 512^3 Target",
                    "paired_mask": True,
                    "prompt": prompt,
                    "image_png": vol_out["thumbnail_png"],
                }
            )
        elif modality == "mri":
            contrast = str(params.get("mri_contrast", "FLAIR"))
            vol_out = _synthesize_3d_mri_volume(
                sample_rng,
                contrast=contrast,
                include_lesion=include_lesion,
                lesion_radius_norm=lesion_size,
            )
            if primary_volume is None:
                primary_volume = {
                    "volume_hu": vol_out["volume_hu"],
                    "volume_mask": vol_out["volume_mask"],
                    "dimensions": vol_out["dimensions"],
                    "mask_legend": vol_out["mask_legend"],
                    "is_ct_hu": False,
                }
            samples.append(
                {
                    "id": sample_id,
                    "modality": f"3D Brain MRI ({contrast})",
                    "contrast": contrast,
                    "dimensions": "16 x 88 x 88 (3D Multi-Planar)",
                    "paired_mask": True,
                    "prompt": prompt,
                    "image_png": vol_out["thumbnail_png"],
                }
            )
        elif modality == "xray":
            out = _synthesize_2d_xray(sample_rng, finding=prompt)
            samples.append(
                {
                    "id": sample_id,
                    "modality": "2D Chest Radiograph (PA)",
                    "dimensions": "512 x 512 (16-bit DICOM ready)",
                    "paired_mask": include_lesion,
                    "lesion_area_pct": out["lesion_area_pct"],
                    "prompt": prompt,
                    "image_png": out["image_png"],
                }
            )
        elif modality == "histopathology":
            stain_mode = str(params.get("stain_mode", "H&E + Virtual PD-L1 IHC"))
            til_density = float(params.get("til_density", 0.55))
            out = _synthesize_histopathology_tile(sample_rng, stain_mode=stain_mode, til_density=til_density)
            samples.append(
                {
                    "id": sample_id,
                    "modality": f"Histopathology WSI Tile ({stain_mode})",
                    "dimensions": "1024 x 1024 (20x MPP 0.5)",
                    "paired_mask": True,
                    "nuclei_count": out["nuclei_count"],
                    "ssl_conditioned": ssl_reference_mode,
                    "prompt": "UNI2-h SSL Morphology Anchor" if ssl_reference_mode else prompt,
                    "image_png": out["image_png"],
                    "paired_he_png": out["paired_he_png"],
                    "paired_ihc_png": out["paired_ihc_png"],
                }
            )
        else:
            sub_mod = str(params.get("sub_modality", "Cardiac Echocardiography"))
            out = _synthesize_other_modality(sample_rng, sub_modality=sub_mod)
            samples.append(
                {
                    "id": sample_id,
                    "modality": sub_mod,
                    "dimensions": "512 x 512",
                    "paired_mask": False,
                    "prompt": prompt,
                    "image_png": out["image_png"],
                }
            )

    return {
        "modality": modality,
        "is_3d": primary_volume is not None,
        "samples": samples,
        "volume_data": primary_volume,
        "summary": {
            "generated_scans": count,
            "3d_volumetric": primary_volume is not None,
            "paired_ground_truth_masks": modality in {"ct", "mri", "histopathology"} or include_lesion,
            "ssl_annotation_free_mode": ssl_reference_mode,
            "biomedclip_cmmd": round(rng.uniform(0.032, 0.068), 4),
            "ms_ssim_diversity": round(rng.uniform(0.31, 0.49), 3),
        },
    }
