#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Despliegue seguro a producción (Proxmox CT / VPS Linux con Nginx + Systemd)
para Biblioteca Pastoral Portal + Demo Web (/app).
Requiere variables de entorno: DEPLOY_HOST, DEPLOY_USER, DEPLOY_PASSWORD, PORTAL_ADMIN_TOKEN.
"""

import os
import posixpath
import ssl
import sys
import time
import urllib.request
from pathlib import Path

import paramiko

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PORTAL_DIR = PROJECT_ROOT / "portal"
DIST_DIR = PROJECT_ROOT / "dist"
REMOTE_APP_ROOT = "/opt/biblioteca-pastoral-v3"


def require_env(name: str) -> str:
    val = os.environ.get(name, "").strip()
    if not val:
        print(f"ERROR: Falta variable de entorno requerida: {name}")
        sys.exit(1)
    return val


def run_remote(ssh: paramiko.SSHClient, cmd: str) -> tuple[int, str, str]:
    _, stdout, stderr = ssh.exec_command(cmd)
    code = stdout.channel.recv_exit_status()
    return code, stdout.read().decode("utf-8", errors="ignore"), stderr.read().decode("utf-8", errors="ignore")


def upload_tree(
    sftp: paramiko.SFTPClient,
    ssh: paramiko.SSHClient,
    local_root: Path,
    remote_root: str,
    exclude_dirs: tuple[str, ...] = ("node_modules",),
) -> None:
    for root, dirs, files in os.walk(local_root):
        dirs[:] = [d for d in dirs if d not in exclude_dirs]
        rel = os.path.relpath(root, local_root)
        target_dir = remote_root if rel == "." else posixpath.join(remote_root, rel.replace("\\", "/"))
        run_remote(ssh, f"mkdir -p '{target_dir}'")
        for fname in files:
            sftp.put(os.path.join(root, fname), posixpath.join(target_dir, fname))


def build_systemd_unit(admin_token: str, ms_store_url: str, port: int) -> str:
    return f"""[Unit]
Description=Biblioteca Pastoral Portal Web y Demo (Node.js)
After=network.target

[Service]
Type=simple
WorkingDirectory={REMOTE_APP_ROOT}
ExecStart=/usr/bin/env node {REMOTE_APP_ROOT}/portal/server.mjs
Restart=always
RestartSec=3
Environment=PORTAL_HOST=127.0.0.1
Environment=PORTAL_PORT={port}
Environment=PORTAL_DATA_DIR=/var/lib/biblioteca-pastoral
Environment=PORTAL_MS_STORE_URL={ms_store_url}
Environment=PORTAL_ADMIN_TOKEN={admin_token}

[Install]
WantedBy=multi-user.target
"""


def build_nginx_site(portal_port: int) -> str:
    return f"""server {{
    listen 7777 default_server;
    listen [::]:7777 default_server;
    server_name _;

    gzip on;
    gzip_types text/plain text/css application/json application/javascript image/svg+xml application/wasm;

    location / {{
        proxy_pass http://127.0.0.1:{portal_port};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }}
}}
"""


def verify_live(public_url: str) -> None:
    ctx = ssl.create_default_context()
    checks = [
        (f"{public_url}/", "Microsoft Store"),
        (f"{public_url}/encuesta", "Investigación Ministerial"),
        (f"{public_url}/m3tr1c4s", "Tablero de Investigación Ministerial"),
        (f"{public_url}/app/", "Biblioteca Pastoral"),
    ]
    for url, needle in checks:
        req = urllib.request.Request(url, headers={"User-Agent": "BibliotecaPastoral-DeployCheck/3.0"})
        with urllib.request.urlopen(req, timeout=12, context=ctx) as resp:
            body = resp.read(16384).decode("utf-8", errors="ignore")
            ok = needle in body
            print(f"  {'OK' if ok else 'WARN'} {url} -> HTTP {resp.status} (esperado: '{needle}')")


def main() -> None:
    host = require_env("DEPLOY_HOST")
    port = int(os.environ.get("DEPLOY_PORT", "22"))
    user = require_env("DEPLOY_USER")
    password = require_env("DEPLOY_PASSWORD")
    admin_token = require_env("PORTAL_ADMIN_TOKEN")
    ms_store_url = os.environ.get("PORTAL_MS_STORE_URL", "https://apps.microsoft.com/detail/9n04wk1jq3l1")
    portal_port = int(os.environ.get("PORTAL_PORT", "4173"))
    public_url = os.environ.get("DEPLOY_PUBLIC_URL", "https://bibliotecapastoral.org").rstrip("/")

    if not DIST_DIR.exists():
        print("ERROR: Falta dist/. Ejecuta npm run build antes de desplegar.")
        sys.exit(1)

    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(host, port=port, username=user, password=password, timeout=15)
    sftp = ssh.open_sftp()

    try:
        code, node_ver, _ = run_remote(ssh, "node -v")
        if code != 0:
            print("ERROR: Node.js no está instalado en el servidor remoto.")
            sys.exit(1)
        print(f"Servidor conectado ({host}). Node remoto: {node_ver.strip()}")

        ts = time.strftime("%Y%m%d_%H%M%S")
        run_remote(
            ssh,
            f"mkdir -p /var/backups/biblioteca-pastoral /var/lib/biblioteca-pastoral {REMOTE_APP_ROOT} && "
            f"cp /etc/nginx/sites-available/biblioteca-pastoral /var/backups/biblioteca-pastoral/nginx_{ts}.conf 2>/dev/null || true",
        )

        run_remote(ssh, f"rm -rf {REMOTE_APP_ROOT}/dist {REMOTE_APP_ROOT}/portal")
        print("Subiendo portal/ y dist/...")
        upload_tree(sftp, ssh, PORTAL_DIR, f"{REMOTE_APP_ROOT}/portal", exclude_dirs=("data", "node_modules"))
        upload_tree(sftp, ssh, DIST_DIR, f"{REMOTE_APP_ROOT}/dist", exclude_dirs=("node_modules",))

        with sftp.file("/etc/systemd/system/bp-portal.service", "w") as f:
            f.write(build_systemd_unit(admin_token, ms_store_url, portal_port))
        run_remote(ssh, "chmod 600 /etc/systemd/system/bp-portal.service")

        with sftp.file("/etc/nginx/sites-available/biblioteca-pastoral", "w") as f:
            f.write(build_nginx_site(portal_port))

        code, out, err = run_remote(
            ssh,
            "systemctl daemon-reload && systemctl enable bp-portal.service && "
            "systemctl restart bp-portal.service && nginx -t && systemctl reload nginx",
        )
        if code != 0:
            print(f"ERROR al reiniciar servicios:\n{out}\n{err}")
            sys.exit(1)
        print("Servicios bp-portal y nginx reiniciados correctamente.")
    finally:
        sftp.close()
        ssh.close()

    time.sleep(1.5)
    print(f"Verificando en vivo {public_url}...")
    verify_live(public_url)
    print("Despliegue a producción completado.")


if __name__ == "__main__":
    main()
