"""Run all six suites in isolated processes, then verify the staged sites offline."""
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from prepare_sites import ROOT, SITES, prepare


def check_packages(target):
    prepare(target)
    for site, (folder, files) in SITES.items():
        source = ROOT / "projects" / folder
        output = target / site
        public = output / "public"
        for name in ["index.html", *files.split()]:
            path = public / ("paper.pdf" if name.endswith(".pdf") else name)
            if path.read_bytes() != (source / name).read_bytes():
                raise ValueError(f"Staged file differs from source: {path}")
        if (source / "server.py").is_file():
            route = "simulate" if site == "cdo-waterfall" else "value"
            entry = output / "api" / (route + ".py")
            # Run from the staged directory. This also catches missing imports.
            subprocess.run([sys.executable, "-B", "-c",
                            f"from api.{route} import handler"], check=True, cwd=output)
            print("Verified", entry.name)
        for path in output.rglob("*"):
            if path.suffix.lower() in {".xls", ".xlsx", ".xlsm", ".ipynb", ".env"}:
                raise ValueError(f"Unexpected source material: {path}")


def main():
    node = shutil.which("node")
    if not node:
        sys.exit("Install Node.js before you start the checks.")
    suites = {
        "credit-desk": [node, "--test", "model.test.mjs"],
        "treasury-desk": [node, "--test", "test.mjs"],
        "cdo-waterfall": [sys.executable, "-B", "-m", "unittest", "test_desk"],
        "tranche-valuation": [sys.executable, "-B", "-m", "unittest", "test_valuation"],
        "corn-hedge": [node, "--test", "test.mjs"],
        "debt-protection": [node, "--test", "test.mjs"],
    }
    if set(suites) != set(SITES):
        sys.exit("Each dashboard must have a test command.")
    failed = []
    for name, command in suites.items():
        print(f"Checking {name}", flush=True)
        directory = ROOT / "projects" / SITES[name][0]
        if subprocess.run(command, cwd=directory).returncode:
            failed.append(name)
    if failed:
        sys.exit("Failed studies: " + ", ".join(failed))
    with TemporaryDirectory() as directory:
        check_packages(Path(directory) / "sites")
    print("All six test suites and staged site checks passed.")


if __name__ == "__main__":
    main()
