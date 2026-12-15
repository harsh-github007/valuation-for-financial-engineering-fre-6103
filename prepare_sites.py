"""Stage a minimal Vercel project per dashboard, outside the checkout."""
from pathlib import Path
from shutil import copyfile
import argparse
import json

ROOT = Path(__file__).resolve().parent
SITES = {
    "corn-hedge": ("05-farmer-brown-hedge", "style.css app.mjs view.mjs model.mjs"),
    "debt-protection": ("06-merton-buffett-structured-transaction", "style.css app.mjs view.mjs model.mjs"),
    "credit-desk": ("01-two-loan-comparison", "desk.css desk.mjs model.mjs"),
    "treasury-desk": ("02-zcb-yield-curve", "style.css app.mjs model.mjs quotes.json refit.json"),
    "cdo-waterfall": ("03-cdo-simulation", "desk.css app.js paper/cdo_paper.pdf"),
    "tranche-valuation": ("04-cdo-lintner-valuation", "style.css app.js paper/valuation.pdf"),
}


def prepare(output):
    if output.resolve().is_relative_to(ROOT):
        raise ValueError("Use a fresh output directory outside the checkout.")
    output.mkdir(parents=True, exist_ok=False)
    for site, (folder, assets) in SITES.items():
        source = ROOT / "projects" / folder
        target = output / site
        public = target / "public"
        public.mkdir(parents=True)
        for name in ["index.html", *assets.split()]:
            copyfile(source / name, public / ("paper.pdf" if name.endswith(".pdf") else name))
        if site == "corn-hedge":
            (public / "figures").mkdir()
            for figure in (source / "figures").glob("*.png"):
                copyfile(figure, public / "figures" / figure.name)
        config = {"framework": None, "outputDirectory": "public"}
        if (source / "server.py").exists():
            route = "simulate" if site == "cdo-waterfall" else "value"
            api = target / "api"
            api.mkdir()
            for name in ["server.py", *[path.name for path in source.glob("cdo_*.py")]]:
                copyfile(source / name, target / name)
            (target / "requirements.txt").write_text("numpy>=1.26,<3\n")
            (api / f"{route}.py").write_text("from server import Handler\n\nclass handler(Handler):\n    pass\n")
            entry = "api/" + route + ".py"
            config = {
                "builds": [
                    {"src": entry, "use": "@vercel/python", "config": {"includeFiles": "*.py"}},
                    {"src": "public/*", "use": "@vercel/static"},
                ],
                "routes": [
                    {"src": "/" + route, "dest": "/" + entry},
                    {"src": "/", "dest": "/public/index.html"},
                    {"src": "/(app.js|desk.css|style.css|paper.pdf)", "dest": "/public/$1"},
                ],
            }
        (target / "vercel.json").write_text(json.dumps(config, indent=2) + "\n")
        print(target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    prepare(parser.parse_args().output)
