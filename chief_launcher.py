import contextlib
import os
import socket
import subprocess
import sys
import time
import urllib.parse
import webbrowser
from pathlib import Path


HOST = "0.0.0.0"
DEFAULT_PORT = 8000
PORT_CANDIDATES = list(range(DEFAULT_PORT, DEFAULT_PORT + 11))
ROOT = Path(__file__).resolve().parent


def port_is_open(host: str, port: int) -> bool:
    with contextlib.closing(socket.socket(socket.AF_INET, socket.SOCK_STREAM)) as sock:
        sock.settimeout(0.4)
        return sock.connect_ex((host, port)) == 0


def start_server(port: int) -> subprocess.Popen[bytes]:
    python_exe = sys.executable
    creation_flags = 0
    startup_info = None

    if os.name == "nt":
        creation_flags = subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.DETACHED_PROCESS
        startup_info = subprocess.STARTUPINFO()
        startup_info.dwFlags |= subprocess.STARTF_USESHOWWINDOW

    return subprocess.Popen(
        [python_exe, "-m", "http.server", str(port), "--bind", HOST],
        cwd=str(ROOT),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        stdin=subprocess.DEVNULL,
        creationflags=creation_flags,
        startupinfo=startup_info,
    )


def wait_for_server(port: int, timeout_seconds: float = 8.0) -> bool:
    start = time.time()
    while time.time() - start < timeout_seconds:
        if port_is_open("127.0.0.1", port):
            return True
        time.sleep(0.2)
    return False


def main() -> int:
    local_ip = get_local_ip()
    port, started_new_server = ensure_server(local_ip)
    if port == 0:
        print("Leslie's CHIEF could not start automatically.")
        print("Please try again, or close older local dashboard windows and retry.")
        return 1

    local_url = f"http://127.0.0.1:{port}"
    launch_url = local_url
    if local_ip:
        share_url = f"http://{local_ip}:{port}"
        encoded_share_url = urllib.parse.quote(share_url, safe=":/")
        launch_url = f"{local_url}/start.html?localAccess={encoded_share_url}"
        print(f"Leslie's CHIEF is ready at {local_url}")
        print(f"Phone access on this Wi-Fi: {share_url}")
    else:
        launch_url = f"{local_url}/start.html"
        print(f"Leslie's CHIEF is ready at {local_url}")

    if not started_new_server:
        print("Reusing an existing CHIEF server.")

    webbrowser.open(launch_url)
    return 0


def ensure_server(local_ip: str) -> tuple[int, bool]:
    for port in PORT_CANDIDATES:
        local_ready = port_is_open("127.0.0.1", port)
        network_ready = bool(local_ip) and port_is_open(local_ip, port)

        if local_ready and network_ready:
            return port, False

        if not local_ready:
            start_server(port)
            if wait_for_server(port):
                return port, True

    return 0, False


def get_local_ip() -> str:
    with contextlib.closing(socket.socket(socket.AF_INET, socket.SOCK_DGRAM)) as sock:
        try:
            sock.connect(("8.8.8.8", 80))
            ip_address = sock.getsockname()[0]
            if ip_address.startswith("127."):
                return ""
            return ip_address
        except OSError:
            return ""


if __name__ == "__main__":
    raise SystemExit(main())
