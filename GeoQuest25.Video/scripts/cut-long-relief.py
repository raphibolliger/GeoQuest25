import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

from PIL import Image

PROJECT = Path(__file__).resolve().parent.parent
TILES = PROJECT / "out" / "relief-tiles"
CROPS = PROJECT / "public" / "long-relief"

WEST, NORTH = 2_475_000, 1_300_000
COLUMNS, ROWS = 18, 12
TILE_PIXELS = 2048
METERS_PER_PIXEL = 10
TILE_METERS = TILE_PIXELS * METERS_PER_PIXEL

COARSE_FACTOR = 4
COARSE_FROM_METERS_PER_PIXEL = 30
CROP_SIZE = (1920, 1080)
CROP_MARGIN = 4

GRID = [(column, row) for row in range(ROWS) for column in range(COLUMNS)]


def tile_path(column, row):
    return TILES / f"{column}-{row}.jpg"


def download_tile(tile):
    path = tile_path(*tile)
    if path.exists():
        return
    column, row = tile
    west, north = WEST + column * TILE_METERS, NORTH - row * TILE_METERS
    query = urlencode(
        {
            "SERVICE": "WMS",
            "VERSION": "1.3.0",
            "REQUEST": "GetMap",
            "LAYERS": "ch.swisstopo.swissalti3d-reliefschattierung",
            "STYLES": "",
            "CRS": "EPSG:2056",
            "BBOX": f"{west},{north - TILE_METERS},{west + TILE_METERS},{north}",
            "WIDTH": TILE_PIXELS,
            "HEIGHT": TILE_PIXELS,
            "FORMAT": "image/jpeg",
        }
    )
    with urlopen(f"https://wms.geo.admin.ch/?{query}", timeout=60) as response:
        if response.headers["content-type"] != "image/jpeg":
            raise RuntimeError(f"swisstopo returned no relief for tile {tile}")
        path.write_bytes(response.read())


def join_tiles():
    country = Image.new("L", (TILE_PIXELS * COLUMNS, TILE_PIXELS * ROWS))

    def paste(tile):
        column, row = tile
        with Image.open(tile_path(column, row)) as image:
            country.paste(image.convert("L"), (column * TILE_PIXELS, row * TILE_PIXELS))

    with ThreadPoolExecutor(8) as pool:
        list(pool.map(paste, GRID))
    return country


def cut(relief, meters_per_pixel, view):
    left = (view["west"] - WEST) / meters_per_pixel
    top = (NORTH - view["north"]) / meters_per_pixel
    right = (view["east"] - WEST) / meters_per_pixel
    bottom = (NORTH - view["south"]) / meters_per_pixel
    x, y = int(left) - CROP_MARGIN, int(top) - CROP_MARGIN
    part = relief.crop((x, y, int(right) + CROP_MARGIN + 1, int(bottom) + CROP_MARGIN + 1))
    return part.resize(CROP_SIZE, Image.LANCZOS, box=(left - x, top - y, right - x, bottom - y))


def main():
    views = json.load(sys.stdin)
    TILES.mkdir(parents=True, exist_ok=True)
    CROPS.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(download_tile, GRID))

    fine = join_tiles()
    coarse = fine.reduce(COARSE_FACTOR)

    def save_crop(numbered_view):
        number, view = numbered_view
        is_coarse = view["metersPerPixel"] > COARSE_FROM_METERS_PER_PIXEL
        crop = cut(coarse, METERS_PER_PIXEL * COARSE_FACTOR, view) if is_coarse else cut(fine, METERS_PER_PIXEL, view)
        crop.save(CROPS / f"{number}.jpg", quality=90)

    with ThreadPoolExecutor(8) as pool:
        list(pool.map(save_crop, enumerate(views)))
    print(f"{len(views)} relief pictures saved to {CROPS}")


if __name__ == "__main__":
    main()
