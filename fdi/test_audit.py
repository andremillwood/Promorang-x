import json
from tempfile import TemporaryDirectory
from pathlib import Path
from audit import run, profile

with TemporaryDirectory() as tmp:
    root = Path(tmp)
    page = root / "index.html"
    for broken in (True, False):
        output = root / ("before" if broken else "after")
        page.write_text('<h1>Reserve</h1>' + ('<button style="width:1800px"></button>' if broken else '<button style="min-height:48px">Reserve access</button>'))
        status = run(page.as_uri(), output)
        assert status == int(broken)
        rows = json.loads((output / "report.json").read_text())
        for w in profile["widths"]:
            row = rows[str(w)]
            assert (output / f"{w}.png").stat().st_size > 0
            assert row["errors"] == (["Horizontal overflow"] if broken else [])
            assert any("accessible name" in item for item in row["warnings"]) == broken
