"""Build a MemoPal UAT request from MemoPal-Year3-Science-Maths.zip.
Requires openpyxl and Pillow. Write to a private file, never a CI log.
"""
import base64
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

import openpyxl
from PIL import Image


def build(path):
    art = {}
    digests = set()
    courses = []
    with zipfile.ZipFile(path) as package:
        for title, subject, start, expected, files in [
            ("三年级科学", "science", 11, (10, 37, 185), ["Science-185.zip"]),
            ("三年级数学", "math", 1, (9, 27, 108), ["Math-01.xlsx", "Math-02-09.zip"])
        ]:
            books, units, lessons, pairs = [], set(), set(), set()
            inputs = []
            for file in files:
                raw = package.read(file)
                if file.endswith(".xlsx"):
                    inputs.append(raw)
                else:
                    with zipfile.ZipFile(io.BytesIO(raw)) as batch:
                        inputs.extend(batch.read(name) for name in sorted(batch.namelist()))
            for number, data in enumerate(inputs, start):
                wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True)
                _, name, language, code, stage = list(wb["Courses"].values)[1]
                rows = list(wb["Units"].values)[1:]
                unit = rows[0][1]
                if (language, code, stage) != ("zh-Hans", subject, "early-primary"):
                    raise ValueError("Wrong course metadata")
                if name != (title if number == 1 else f"{title} · {number} · {unit}") or unit in units:
                    raise ValueError("Unexpected unit sequence")
                units.add(unit)
                entries = {}
                for key, word, meaning, picture, *rest in list(wb["Words"].values)[1:]:
                    image = package.read(f"images/{picture}.webp")
                    digest = hashlib.sha256(image).digest()
                    if picture in art or digest in digests or (word, meaning) in pairs or any(rest):
                        raise ValueError("Duplicate or unsupported row")
                    im = Image.open(io.BytesIO(image))
                    im.load()
                    if im.format != "WEBP":
                        raise ValueError("Wrong format")
                    digests.add(digest)
                    pairs.add((word, meaning))
                    art[picture] = base64.b64encode(image).decode()
                    entries.setdefault(key, []).append(dict(text=word, meaning=meaning, pictureKey=picture))
                group = []
                for _, label, order, key, lesson in rows:
                    if label != unit or lesson in lessons or int(order) != len(group)+1:
                        raise ValueError("Conflicting lesson")
                    lessons.add(lesson)
                    group.append(dict(title=lesson, continueUnit=bool(group), entries=entries.pop(key), unitTitle=unit))
                if entries:
                    raise ValueError("Unplaced cards")
                books.append(dict(title=f"{title} · {number} · {unit}", languageCode=language,
                                  units=group, subjectCode=subject, learningStage=stage))
            if (len(books), len(lessons), len(pairs)) != expected:
                raise ValueError("Incomplete package")
            courses.append(dict(title=title, books=books, start=start, subject=subject,
                                existingLessons=10 if start == 11 else 0, existingCards=50 if start == 11 else 0))
    return dict(courses=courses, pictures=art, confirmPublicPractice=False)


if __name__ == "__main__":
    with Path(sys.argv[2]).open("x") as output:
        json.dump(build(sys.argv[1]), output, ensure_ascii=False, separators=(",", ":"))
