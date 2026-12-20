"""Read-only Chromium audit. Use a trusted preview with non-sensitive data."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

profile = json.loads(Path(__file__).with_name("profile.json").read_text())
checks = """() => {
 const errors = [], warnings = [];
 if (!document.body.innerText.trim()) errors.push("No visible text");
 if (document.documentElement.scrollWidth > innerWidth + 1) errors.push("Horizontal overflow");
 if (!document.querySelector('h1')) warnings.push("Missing h1");
 for (const el of document.querySelectorAll('button,a[href],input,textarea,select,img')) {
   const rect = el.getBoundingClientRect();
   if (!rect.width || !rect.height || getComputedStyle(el).visibility !== 'visible') continue;
   const id = el.localName + (el.id ? '#' + el.id : ' at y=' + Math.round(rect.top));
   if (el.matches('img')) {
     if (!el.hasAttribute('alt')) warnings.push('Missing alt '+id);
     continue;
   }
   const refs = (el.getAttribute('aria-labelledby') || '').split(/\\s+/);
   if (!(el.innerText.trim() || el.getAttribute('aria-label') || el.title ||
     el.labels?.length || el.querySelector('img[alt]:not([alt=""])') ||
     refs.some(x=>document.getElementById(x)?.textContent.trim()) ||
     el.matches('input[type=submit],input[type=reset]'))) warnings.push('Check accessible name '+id);
   if (Math.min(rect.width,rect.height)<44) warnings.push('Check target size '+id);
 }
 return {errors,warnings};
}"""

def run(url, folder):
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=False)
    report = {}
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for width in profile["widths"]:
            page = browser.new_page(viewport={"width": width, "height": 844},
                                    reduced_motion="reduce")
            try:
                response = page.goto(url, wait_until="domcontentloaded", timeout=20000)
                page.wait_for_function("document.body?.innerText.trim().length > 0", timeout=8000)
                page.evaluate("document.fonts.ready")
                page.wait_for_timeout(500)
                row = page.evaluate(checks)
                if response and not response.ok:
                    row["errors"].append(f"HTTP {response.status}")
                page.screenshot(path=folder / f"{width}.png", full_page=True)
            except Exception as exc:
                row = {"errors": [type(exc).__name__ + " during page audit"], "warnings": []}
            finally:
                page.close()
            report[width] = row
        browser.close()
    (folder / "report.json").write_text(json.dumps(report, indent=2))
    print({w: (len(r["errors"]),len(r["warnings"])) for w,r in report.items()})
    return int(any(r["errors"] for r in report.values()))

if __name__ == "__main__":
    sys.exit(run(*sys.argv[1:]))
