"""Encrypt a built MechBeat browser studio for the closed beta page."""
import argparse
from hashlib import pbkdf2_hmac
import json
import os
from pathlib import Path
import secrets

from cryptography.hazmat.primitives.ciphers.aead import AESGCM


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path)
    parser.add_argument("output", type=Path)
    passwords = parser.add_mutually_exclusive_group(required=True)
    passwords.add_argument("--password-file", type=Path, help="Reuse a studio-issued high-entropy password")
    passwords.add_argument("--new-password-file", type=Path, help="Create a random password outside the site repository")
    args = parser.parse_args()

    repo = Path(__file__).resolve().parents[1]
    password_path = (args.password_file or args.new_password_file).resolve()
    if password_path.is_relative_to(repo):
        parser.error("Store the beta password outside the site repository.")
    if len({args.bundle.resolve(), args.output.resolve(), password_path}) != 3:
        parser.error("Use separate paths for the studio source bundle, encrypted package, and password.")

    bundle = args.bundle.read_bytes()
    try:
        package = json.loads(bundle)
    except (UnicodeError, ValueError):
        parser.error("Supply a browser studio bundle from integrations/browser/build.py.")
    if (not isinstance(package, dict) or package.get("version") != 1
            or not all(isinstance(package.get(field), str) for field in ("html", "css", "runtime", "preview", "app"))):
        parser.error("The studio bundle has an unsupported schema.")
    if args.new_password_file:
        password = secrets.token_urlsafe(24)
        # Refuse to replace a password file when rotating releases.
        with os.fdopen(os.open(password_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as secret:
            secret.write(password + "\n")
    else:
        password = password_path.read_text(encoding="utf-8").rstrip("\r\n")
    if not 24 <= len(password) <= 128:
        parser.error("Use a studio-generated password between 24 and 128 characters.")

    salt, nonce = secrets.token_bytes(16), secrets.token_bytes(12)
    header = b"SFGMBE01" + salt + nonce
    key = pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 600_000, dklen=32)
    args.output.write_bytes(header + AESGCM(key).encrypt(nonce, bundle, header))


if __name__ == "__main__":
    main()
