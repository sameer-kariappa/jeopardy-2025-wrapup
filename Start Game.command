#!/bin/bash
# Double-click to play. Runs the game from this folder and opens it in your browser.
# Leave this window open while you play. Close it when you're done.
cd "$(dirname "$0")" || exit 1
exec python3 - <<'PY'
import http.server, subprocess, threading

PORT = 8025
URL = f"http://localhost:{PORT}/"

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # edits show up on refresh
        super().end_headers()
    def log_message(self, *args):
        pass

def open_browser():
    # Chrome if it's installed, otherwise the default browser.
    if subprocess.call(["open", "-a", "Google Chrome", URL], stderr=subprocess.DEVNULL):
        subprocess.call(["open", URL])

try:
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
except OSError:
    print("The game is already running, so this just opens it again.")
    open_browser()
    raise SystemExit

print("The game is running at", URL)
print("Leave this window open while you play. Close it when you're done.")
threading.Timer(0.5, open_browser).start()
server.serve_forever()
PY
