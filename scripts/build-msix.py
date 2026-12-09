#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Empaquetador oficial MSIX para Microsoft Partner Center (Store ID: 9N04WK1JQ3L1).
Genera packaging/store-assets/BibliotecaPastoral_v<version>.0_x64.msix
a partir de src-tauri/target/release/biblioteca-pastoral.exe.
"""

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from PIL import Image

PROJECT_ROOT = Path(__file__).resolve().parent.parent
TAURI_CONF = PROJECT_ROOT / "src-tauri" / "tauri.conf.json"

IDENTITY_NAME = "TechService.BibliotecaPastoral"
PUBLISHER = "CN=70EC4D16-F71B-44B3-8A94-9AA39316FC72"
PUBLISHER_DISPLAY_NAME = "Tech Service"
DISPLAY_NAME = "Biblioteca Pastoral"
DESCRIPTION = (
    "Suite pastoral 100% libre y gratuita Offline-First de estudio bíblico RVR1909, "
    "Concordancia Strong (Hebreo y Griego), series, calendario, Modo Púlpito y PDF A4."
)


def find_makeappx() -> str:
    env_path = os.environ.get("MAKEAPPX_PATH", "").strip()
    if env_path and os.path.exists(env_path):
        return env_path

    in_path = shutil.which("makeappx.exe") or shutil.which("makeappx")
    if in_path:
        return in_path

    kits_root = Path(os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")) / "Windows Kits" / "10" / "bin"
    if kits_root.exists():
        matches = sorted(kits_root.glob("*/x64/makeappx.exe"), reverse=True)
        if matches:
            return str(matches[0])

    raise FileNotFoundError(
        "No se encontró makeappx.exe. Define la variable de entorno MAKEAPPX_PATH apuntando a makeappx.exe (x64)."
    )


def generate_assets(icon_src: Path, assets_dir: Path) -> None:
    assets_dir.mkdir(parents=True, exist_ok=True)
    img = Image.open(icon_src).convert("RGBA")
    img.resize((50, 50), Image.Resampling.LANCZOS).save(assets_dir / "StoreLogo.png", "PNG")
    img.resize((44, 44), Image.Resampling.LANCZOS).save(assets_dir / "Square44x44Logo.png", "PNG")
    img.resize((150, 150), Image.Resampling.LANCZOS).save(assets_dir / "Square150x150Logo.png", "PNG")

    wide = Image.new("RGBA", (310, 150), (7, 12, 26, 255))
    icon_96 = img.resize((96, 96), Image.Resampling.LANCZOS)
    wide.paste(icon_96, ((310 - 96) // 2, (150 - 96) // 2), icon_96)
    wide.save(assets_dir / "Wide310x150Logo.png", "PNG")


def write_manifest(staging_dir: Path, msix_version: str) -> None:
    xml = f"""<?xml version="1.0" encoding="utf-8"?>
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap rescap">

  <Identity
    Name="{IDENTITY_NAME}"
    Publisher="{PUBLISHER}"
    Version="{msix_version}"
    ProcessorArchitecture="x64" />

  <Properties>
    <DisplayName>{DISPLAY_NAME}</DisplayName>
    <PublisherDisplayName>{PUBLISHER_DISPLAY_NAME}</PublisherDisplayName>
    <Logo>Assets\\StoreLogo.png</Logo>
    <Description>{DESCRIPTION}</Description>
  </Properties>

  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.22621.0" />
  </Dependencies>

  <Resources>
    <Resource Language="es-es" />
    <Resource Language="en-us" />
    <Resource Language="pt-br" />
    <Resource Language="de-de" />
    <Resource Language="fr-fr" />
    <Resource Language="hi-in" />
  </Resources>

  <Applications>
    <Application Id="App" Executable="biblioteca-pastoral.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements
        DisplayName="{DISPLAY_NAME}"
        Description="{DESCRIPTION}"
        BackgroundColor="#070C1A"
        Square150x150Logo="Assets\\Square150x150Logo.png"
        Square44x44Logo="Assets\\Square44x44Logo.png">
        <uap:DefaultTile Wide310x150Logo="Assets\\Wide310x150Logo.png" />
      </uap:VisualElements>
    </Application>
  </Applications>

  <Capabilities>
    <Capability Name="internetClient" />
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
"""
    (staging_dir / "AppxManifest.xml").write_text(xml, encoding="utf-8")


def main() -> None:
    conf = json.loads(TAURI_CONF.read_text(encoding="utf-8"))
    semver = conf.get("version", "3.0.0")
    msix_version = f"{semver}.0" if semver.count(".") == 2 else semver

    cargo_toml = (PROJECT_ROOT / "src-tauri" / "Cargo.toml").read_text(encoding="utf-8")
    if 'custom-protocol = ["tauri/custom-protocol"]' not in cargo_toml:
        print("ERROR: src-tauri/Cargo.toml debe definir custom-protocol = [\"tauri/custom-protocol\"] para empaquetar frontendDist.")
        sys.exit(1)

    release_exe = PROJECT_ROOT / "src-tauri" / "target" / "release" / "biblioteca-pastoral.exe"
    icon_src = PROJECT_ROOT / "src-tauri" / "icons" / "icon.png"
    staging_dir = PROJECT_ROOT / "dist-msix-staging"
    out_msix = PROJECT_ROOT / "packaging" / "store-assets" / f"BibliotecaPastoral_v{msix_version}_x64.msix"

    if not release_exe.exists():
        print(f"ERROR: No existe el binario compilado: {release_exe}")
        sys.exit(1)

    if staging_dir.exists():
        shutil.rmtree(staging_dir)
    staging_dir.mkdir(parents=True, exist_ok=True)

    shutil.copy2(release_exe, staging_dir / "biblioteca-pastoral.exe")
    generate_assets(icon_src, staging_dir / "Assets")
    write_manifest(staging_dir, msix_version)

    makeappx = find_makeappx()
    out_msix.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([makeappx, "pack", "/d", str(staging_dir), "/p", str(out_msix), "/o"], check=True)
    shutil.rmtree(staging_dir, ignore_errors=True)

    size_mb = out_msix.stat().st_size / (1024 * 1024)
    print(f"OK: MSIX v{msix_version} generado ({size_mb:.2f} MB) -> {out_msix}")


if __name__ == "__main__":
    main()
