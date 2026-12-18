import argparse
import json
import os
import time
from pathlib import Path
import requests

API_KEY = os.getenv("FREESOUND_API_KEY", "OblgOcMsPgwaqF6E13oT82hLyP0i2TfJOCTydl1E").strip()

ROOT_DIR = Path(__file__).resolve().parent.parent
BASE_OUT_DIR = ROOT_DIR / "assets_library" / "sfx"
MANIFEST_PATH = BASE_OUT_DIR / "catalog.json"
CATALOG_MD_PATH = BASE_OUT_DIR / "CATALOG.md"

# 105 nhóm hiệu ứng SFX (query, min_sec, max_sec)
SFX_PACK = {
    "01_paper_craft": {
        "page_turn_soft": ("paper page turn soft", 0.2, 3.0),
        "page_flip_fast": ("book pages flipping fast", 0.3, 3.5),
        "book_open": ("hardcover book open", 0.2, 3.0),
        "book_close": ("hardcover book close thud", 0.2, 2.5),
        "paper_pop": ("cardboard paper pop", 0.1, 2.0),
        "paper_fold": ("paper folding crease", 0.2, 3.0),
        "paper_slide": ("paper sliding on table", 0.2, 3.0),
        "paper_rustle": ("soft paper rustle", 0.3, 4.0),
        "paper_crumple": ("paper crumple short", 0.2, 3.0),
        "paper_tear": ("paper rip tear", 0.2, 3.0),
        "scissor_snip": ("scissors cutting paper", 0.1, 2.5),
        "pencil_sketch": ("pencil drawing paper short", 0.3, 4.0),
    },
    "02_cartoon_motion": {
        "pop_mouth": ("cartoon pop mouth", 0.05, 1.5),
        "pop_bubble": ("cartoon bubble pop", 0.05, 1.5),
        "boing_spring": ("cartoon boing spring", 0.1, 2.5),
        "jump_hop": ("cartoon jump hop", 0.1, 2.0),
        "whoosh_soft": ("soft whoosh transition", 0.2, 2.5),
        "whoosh_fast": ("fast swoosh cartoon", 0.1, 2.0),
        "slide_up": ("slide whistle up", 0.2, 2.5),
        "slide_down": ("slide whistle down", 0.2, 2.5),
        "blink_pop": ("cartoon blink wink pop", 0.05, 1.5),
        "tiptoe_sneak": ("cartoon tiptoe pizzicato", 0.3, 4.5),
        "zip_zoom": ("cartoon zip zoom away", 0.1, 2.0),
        "spin_twirl": ("cartoon spin twirl", 0.2, 2.5),
        "wobble_shake": ("cartoon wobble shake", 0.2, 3.0),
        "squish_plop": ("cartoon squish plop", 0.1, 2.0),
        "bonk_wood": ("cartoon wood bonk", 0.1, 2.0),
        "ding_idea": ("bright bell ding idea", 0.2, 3.0),
        "sparkle_magic": ("magic sparkle chime short", 0.3, 4.0),
        "fail_trombone": ("sad trombone fail cartoon", 0.4, 4.5),
    },
    "03_emotions_reactions": {
        "gasp_surprise": ("cartoon gasp surprise", 0.2, 2.5),
        "kids_giggle": ("child giggle cute short", 0.3, 3.5),
        "sigh_relief": ("soft sigh relief", 0.3, 3.0),
        "shiver_cold": ("shivering teeth chatter cold", 0.3, 4.0),
        "sniffle_sad": ("soft sniffle", 0.2, 2.5),
        "yawn_sleepy": ("gentle yawn sleepy", 0.4, 4.0),
        "snore_cute": ("soft cartoon snoring", 0.5, 4.5),
        "gulp_swallow": ("cartoon gulp swallow", 0.1, 2.0),
        "hiccup_cute": ("cartoon hiccup", 0.1, 2.0),
        "hmm_curious": ("marimba curious question short", 0.2, 3.0),
    },
    "04_animals": {
        "rooster_crow": ("rooster crowing", 0.5, 5.0),
        "chicken_cluck": ("chicken clucking", 0.3, 4.0),
        "duckling_chirp": ("duckling chick cheep", 0.2, 3.5),
        "duck_quack": ("duck quack", 0.2, 3.5),
        "pig_oink": ("pig oink grunt", 0.2, 4.0),
        "dog_bark_small": ("small dog bark", 0.2, 3.5),
        "dog_sniff": ("dog sniffing", 0.3, 4.0),
        "dog_pant": ("dog panting happy", 0.4, 4.0),
        "cat_meow": ("cute cat meow", 0.2, 3.5),
        "cat_purr": ("cat purring soft", 0.5, 5.0),
        "goat_bleat": ("goat bleat", 0.3, 4.0),
        "sheep_baa": ("sheep baa", 0.3, 4.0),
        "wolf_growl": ("wolf growl low", 0.4, 4.5),
        "wolf_howl": ("wolf howl distant", 0.8, 6.0),
        "bear_growl": ("bear growl", 0.4, 4.5),
        "frog_croak": ("frog croak ribbit", 0.2, 3.5),
        "cow_buffalo_moo": ("cow moo low", 0.5, 5.0),
        "songbird_chirp": ("songbird chirping morning", 0.5, 5.0),
        "owl_hoot": ("owl hoot night soft", 0.4, 4.5),
        "bee_buzz": ("bee buzzing", 0.4, 4.5),
        "wings_flutter": ("bird wings flutter", 0.2, 3.0),
        "mouse_squeak": ("mouse squeak", 0.1, 2.5),
    },
    "05_home_daily": {
        "door_knock": ("wooden door knock", 0.2, 3.5),
        "door_creak": ("wooden door creak open", 0.3, 4.0),
        "door_close": ("wooden door close", 0.2, 3.0),
        "footsteps_wood": ("footsteps wooden floor soft", 0.4, 4.5),
        "footsteps_grass": ("footsteps walking grass", 0.4, 4.5),
        "running_light": ("light footsteps running", 0.4, 4.5),
        "egg_crack": ("egg shell crack", 0.1, 3.0),
        "crunch_apple": ("apple bite crunch", 0.2, 3.0),
        "crunch_carrot": ("carrot bite crunch", 0.2, 3.0),
        "candy_wrapper": ("candy wrapper crinkle", 0.2, 3.5),
        "toothbrush": ("brushing teeth", 0.5, 5.0),
        "water_pour": ("water pouring cup", 0.4, 4.5),
        "bath_splash": ("water splash bath", 0.3, 4.0),
        "soap_bubbles": ("soap bubbles popping", 0.3, 4.0),
        "clock_tick": ("wooden clock ticking soft", 0.8, 5.0),
        "fireplace_warm": ("cozy fireplace crackle soft", 1.5, 7.0),
    },
    "06_nature_weather": {
        "wind_gentle": ("gentle breeze wind trees", 1.5, 7.0),
        "wind_winter": ("cold winter wind soft", 1.5, 7.0),
        "rain_gentle": ("gentle rain soft", 1.5, 7.0),
        "rain_window": ("rain on window cozy", 1.5, 7.0),
        "thunder_soft": ("distant thunder soft", 1.0, 6.0),
        "water_drip": ("water drop dripping echo", 0.2, 3.5),
        "ice_crack": ("ice cracking melt", 0.2, 3.5),
        "stream_brook": ("small brook stream gentle", 1.5, 7.0),
        "pond_splash": ("stone splash pond water", 0.2, 3.5),
        "snow_footsteps": ("footsteps crunching snow", 0.4, 4.5),
        "leaves_rustle": ("leaves rustling bush", 0.3, 4.0),
        "night_crickets": ("crickets night calm", 1.5, 7.0),
        "forest_morning": ("forest morning birds gentle", 1.5, 7.0),
    },
    "07_storybook_stingers": {
        "harp_gliss": ("harp glissando fairy tale", 0.5, 5.0),
        "music_box_note": ("music box gentle chime", 0.5, 5.0),
        "celesta_twinkle": ("celesta twinkle lullaby", 0.4, 4.5),
        "xylophone_up": ("xylophone run up happy", 0.3, 3.5),
        "xylophone_down": ("xylophone run down", 0.3, 3.5),
        "kalimba_soft": ("kalimba soft chord", 0.4, 4.5),
        "wind_chime": ("soft wind chimes", 0.5, 5.0),
        "bedtime_bell": ("soft bell chime warm", 0.5, 5.0),
    },
    "08_impacts_transitions": {
        "heavy_footstep": ("heavy footsteps thud", 0.3, 4.0),
        "soft_thud": ("soft thud pillow drop", 0.1, 2.5),
        "tree_shake": ("shaking tree branches leaves", 0.4, 4.5),
        "branch_snap": ("twig branch snap", 0.1, 2.5),
        "curtain_swoosh": ("fabric cloth swoosh", 0.2, 3.0),
        "tada_cheerful": ("short cheerful harp fanfare", 0.4, 4.5),
    },
}


def load_catalog() -> dict:
    if MANIFEST_PATH.exists():
        try:
            return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def save_catalog(catalog: dict):
    BASE_OUT_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")

    # Xuất thêm CATALOG.md gọn nhẹ cho AI agent đọc nhanh
    lines = [
        "# SFX Library Catalog (`assets_library/sfx/`)",
        "",
        "Danh sách toàn bộ hiệu ứng âm thanh đã tải sẵn trên máy. Khi tạo `sfx_cue.json`, chỉ chọn các đường dẫn có trong bảng dưới đây.",
        "",
    ]
    by_cat: dict[str, list[dict]] = {}
    for rel_path, meta in sorted(catalog.items()):
        if not (ROOT_DIR / rel_path).exists():
            continue
        by_cat.setdefault(meta["category"], []).append({"path": rel_path, **meta})

    for cat, items in sorted(by_cat.items()):
        lines.append(f"## {cat} ({len(items)} files)")
        lines.append("| File | Duration | Name |")
        lines.append("| :--- | :---: | :--- |")
        for it in items:
            safe_name = str(it.get("name", "")).replace("|", "-")
            lines.append(f"| `{it['path']}` | {it['duration']:.2f}s | {safe_name} |")
        lines.append("")

    CATALOG_MD_PATH.write_text("\n".join(lines), encoding="utf-8")


def freesound_search(query: str, min_d: float, max_d: float, limit: int, session: requests.Session):
    url = "https://freesound.org/apiv2/search/text/"
    headers = {"Authorization": f"Token {API_KEY}"}
    params = {
        "query": query,
        "filter": f"duration:[{min_d} TO {max_d}]",
        "sort": "rating_desc",
        "fields": "id,name,duration,previews,avg_rating,num_downloads",
        "page_size": max(limit * 2, 5),
    }

    for attempt in range(4):
        try:
            resp = session.get(url, params=params, headers=headers, timeout=25)
        except requests.RequestException as e:
            print(f"  [Mạng lỗi, thử lại {attempt + 1}/4]: {e}")
            time.sleep(2.5)
            continue

        if resp.status_code == 401:
            print(f"[LỖI 401] Key không hợp lệ (độ dài: {len(API_KEY)} ký tự).")
            print("Phản hồi Freesound:", resp.text)
            raise SystemExit(1)

        if resp.status_code == 429:
            wait = int(resp.headers.get("Retry-After", 15))
            print(f"  [Rate limit 429] Tạm nghỉ {wait}s rồi chạy tiếp...")
            time.sleep(wait)
            continue

        resp.raise_for_status()
        results = resp.json().get("results", [])
        # Nếu lọc duration hơi gắt mà không ra kết quả thì nới rộng nhẹ
        if not results and attempt == 0:
            params["filter"] = f"duration:[0.05 TO {max(max_d + 4.0, 10.0)}]"
            params["sort"] = "score"
            continue
        return results[:limit]

    return []


def download_one_group(category: str, name: str, query: str, min_d: float, max_d: float, samples: int, catalog: dict, session: requests.Session):
    cat_dir = BASE_OUT_DIR / category
    cat_dir.mkdir(parents=True, exist_ok=True)

    # Kiểm tra xem đã đủ số file yêu cầu chưa (resume thông minh)
    existing = [cat_dir / f"{name}_{i}.mp3" for i in range(1, samples + 1) if (cat_dir / f"{name}_{i}.mp3").exists()]
    if len(existing) >= samples:
        print(f"[Skip - Đủ {samples}] {category}/{name}")
        return

    results = freesound_search(query, min_d, max_d, samples, session)
    if not results:
        print(f"[Trống] {category}/{name} ({query})")
        return

    for idx, item in enumerate(results, 1):
        out_file = cat_dir / f"{name}_{idx}.mp3"
        rel_path = out_file.relative_to(ROOT_DIR).as_posix()

        if out_file.exists():
            continue

        mp3_url = item.get("previews", {}).get("preview-hq-mp3") or item.get("previews", {}).get("preview-lq-mp3")
        if not mp3_url:
            continue

        try:
            audio = session.get(mp3_url, timeout=30)
            audio.raise_for_status()
            out_file.write_bytes(audio.content)
        except requests.RequestException as e:
            print(f"  [Lỗi tải file] {rel_path}: {e}")
            continue

        catalog[rel_path] = {
            "category": category,
            "key": name,
            "query": query,
            "freesound_id": item.get("id"),
            "name": item.get("name", ""),
            "duration": float(item.get("duration", 0.0)),
            "rating": item.get("avg_rating", 0),
        }
        print(f"[OK] {rel_path} ({item['duration']:.2f}s) - {item['name']}")

    # Giãn nhịp ~1.1s để không đụng giới hạn 60 req/phút của Freesound
    time.sleep(1.1)


def main():
    parser = argparse.ArgumentParser(description="Tải kho hiệu ứng âm thanh (SFX) từ Freesound cho MiStorybook")
    parser.add_argument("--samples", type=int, default=2, help="Số bản tải mỗi từ khóa (mặc định: 2; muốn nhiều nữa đặt 3)")
    parser.add_argument("--only", nargs="+", help="Chỉ tải các thư mục chỉ định, VD: --only 01_paper_craft 04_animals")
    parser.add_argument("--search", type=str, help="Tìm và tải lẻ 1 hiệu ứng tùy chọn, VD: --search 'elephant trumpet'")
    parser.add_argument("--save", type=str, help="Đường dẫn lưu cho --search dạng 'folder/name', VD: '04_animals/elephant'")
    parser.add_argument("--max-sec", type=float, default=6.0, help="Thời lượng tối đa khi dùng --search")
    args = parser.parse_args()

    if "DAN_API_KEY" in API_KEY or len(API_KEY) < 20:
        raise SystemExit("Hãy dán đúng Client secret / Api key (40 ký tự) từ freesound.org/apiv2/apply/ vào API_KEY.")

    catalog = load_catalog()
    session = requests.Session()

    try:
        if args.search:
            if not args.save or "/" not in args.save:
                raise SystemExit("Khi dùng --search cần kèm --save dạng 'ten_thu_muc/ten_file', VD: --save 04_animals/elephant")
            cat, name = args.save.split("/", 1)
            download_one_group(cat, name, args.search, 0.1, args.max_sec, args.samples, catalog, session)
            return

        selected_cats = args.only if args.only else list(SFX_PACK.keys())
        total_groups = sum(len(SFX_PACK[c]) for c in selected_cats if c in SFX_PACK)
        done = 0

        for cat in selected_cats:
            if cat not in SFX_PACK:
                print(f"[Cảnh báo] Không có nhóm '{cat}'. Các nhóm hợp lệ: {', '.join(SFX_PACK.keys())}")
                continue
            print(f"\n=== Đang tải nhóm: {cat} ({len(SFX_PACK[cat])} loại) ===")
            for name, (query, min_d, max_d) in SFX_PACK[cat].items():
                done += 1
                print(f"({done}/{total_groups}) {name} ...", end=" ")
                download_one_group(cat, name, query, min_d, max_d, args.samples, catalog, session)
    finally:
        save_catalog(catalog)
        print(f"\nĐã cập nhật mục lục cho Agent tại: {CATALOG_MD_PATH}")


if __name__ == "__main__":
    main()