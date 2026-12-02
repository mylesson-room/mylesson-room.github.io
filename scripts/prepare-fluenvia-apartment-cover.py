"""Fetch the licensed apartment cover into the static site before tests/deployment.
No browser-side third-party request. A checked-in JPEG, when available, wins.
Source: https://commons.wikimedia.org/wiki/File:Modern_living_room_with_stylish_furniture_and_a_view_of_the_outdoors_in_a_cozy_apartment_setting.jpg
Author: Shixart1985, CC BY 2.0.
"""
import pathlib
import urllib.request
import hashlib
import subprocess
import tempfile
from PIL import Image

target = pathlib.Path(__file__).resolve().parent.parent / "assets/fluenvia-apartment-cover.jpg"
source_url = "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Modern_living_room_with_stylish_furniture_and_a_view_of_the_outdoors_in_a_cozy_apartment_setting.jpg/960px-Modern_living_room_with_stylish_furniture_and_a_view_of_the_outdoors_in_a_cozy_apartment_setting.jpg"
if not target.exists():
    with tempfile.TemporaryDirectory() as tmp:
        downloaded = pathlib.Path(tmp) / "source.jpg"
        subprocess.run(["curl","--fail","--location","--retry","3","--connect-timeout","15","--max-time","90","--user-agent","Fluenvia-Education/1.0 (https://fluenvia.ru/)","--output",str(downloaded),source_url],check=True)
        with Image.open(downloaded) as photo:
            if photo.format != "JPEG" or photo.width < 700 or photo.height < 400:
                raise ValueError("Unexpected apartment cover image")
            photo = photo.convert("RGB")
            photo.thumbnail((1200,800))
            photo.save(target,format="JPEG",quality=88,optimize=True)
with Image.open(target) as photo:
    photo.verify()
print("Apartment cover ready:",target.name,hashlib.sha256(target.read_bytes()).hexdigest())
