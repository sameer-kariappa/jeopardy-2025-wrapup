#!/usr/bin/env python3
"""Encrypt questions.js into questions.enc.js for the password lock.

Run after every edit to questions.js:
    python3 encrypt.py
It asks for the password, then writes questions.enc.js. Refresh the browser.
"""
import base64, getpass, hashlib, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
MARK = b"/*JEOPARDY-OK*/"
ITER = 200000

pw = os.environ.get("JEOPARDY_PASSWORD") or getpass.getpass("Password: ")
if not pw:
    sys.exit("No password given.")

with open(os.path.join(HERE, "questions.js"), "rb") as f:
    plain = MARK + f.read()

salt = os.urandom(16)
bits = hashlib.pbkdf2_hmac("sha256", pw.encode("utf-8"), salt, ITER, 48)
key, iv = bits[:32], bits[32:]
cipher = subprocess.run(
    ["openssl", "enc", "-aes-256-cbc", "-K", key.hex(), "-iv", iv.hex()],
    input=plain, capture_output=True, check=True,
).stdout

payload = {
    "salt": base64.b64encode(salt).decode(),
    "iter": ITER,
    "data": base64.b64encode(cipher).decode(),
}
with open(os.path.join(HERE, "questions.enc.js"), "w") as f:
    f.write("// Encrypted game questions. Edit questions.js, then run: python3 encrypt.py\n")
    f.write("window.LOCKED = " + json.dumps(payload) + ";\n")
print("Wrote questions.enc.js")
