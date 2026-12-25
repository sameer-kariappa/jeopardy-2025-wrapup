#!/usr/bin/env python3
"""Lock questions.js into questions.enc.js, which is what the game and the website read.

Run after every edit:
    python3 encrypt.py
It asks for the password. Then refresh the browser.
"""
import base64, getpass, hashlib, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
MARK = b"/*JEOPARDY-OK*/"
ITER = 600000

pw = os.environ.get("JEOPARDY_PASSWORD") or getpass.getpass("Password: ")
pw = re.sub(r"[\s_-]+", "-", pw.strip().lower())  # lock.js does the same to what players type
if not pw:
    sys.exit("No password given.")

def path(name):
    return os.path.join(HERE, name)

with open(path("questions.js"), "rb") as f:
    plain = MARK + f.read()

# Keep the salt between runs, so phones that are already unlocked stay unlocked.
found = None
if os.path.exists(path("questions.enc.js")):
    with open(path("questions.enc.js"), encoding="utf-8") as f:
        found = re.search(r'"salt": "([^"]+)"', f.read())
salt = base64.b64decode(found[1]) if found else os.urandom(16)
key, iv = hashlib.pbkdf2_hmac("sha256", pw.encode("utf-8"), salt, ITER, 32), os.urandom(16)
cipher = subprocess.run(
    ["openssl", "enc", "-aes-256-cbc", "-K", key.hex(), "-iv", iv.hex()],
    input=plain, capture_output=True, check=True,
).stdout

version = os.urandom(4).hex()  # makes browsers fetch the new files after an update
with open(path("questions.enc.js"), "w", encoding="utf-8") as f:
    f.write("// Encrypted game questions. Edit questions.js, then run: python3 encrypt.py\n")
    f.write("window.LOCKED = " + json.dumps({
        "salt": base64.b64encode(salt).decode(), "iter": ITER, "version": version,
        "data": base64.b64encode(iv + cipher).decode()}) + ";\n")
with open(path("index.html"), encoding="utf-8") as f:
    page = f.read()
with open(path("index.html"), "w", encoding="utf-8") as f:
    f.write(re.sub(r"\?v=\w+", "?v=" + version, page))
print("Wrote questions.enc.js")
