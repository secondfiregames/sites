# Closed browser beta

Build the JSON bundle from the private MechBeat repository with `python integrations/browser/build.py /private/path/studio.json`. Encrypt it from this repository using Python 3.11+ with `cryptography` installed.

```bash
python _tools/pack_beta.py /private/path/studio.json ai/studio-beta-2.bin --password-file /private/path/mechbeat-beta-password.txt
```

Keep the unencrypted bundle and password outside the site checkout. Use `--new-password-file` for a new group and share the password privately. Web Crypto over HTTPS unlocks the encrypted bundle in the browser. The studio processes MP3 and WAV files on the device. Automatic analysis and the manual chart validator load the pinned Pyodide runtime on first use.

Anyone with the shared beta password can open the studio or copy the decrypted bundle. Individual accounts and revocation require an authentication service.

## Public file checks

Run `python3 _tools/verify_public_files.py` before pushing. The PR check also builds GitHub Pages and checks the exact output inventory. Review new public assets before adding names to the list. Keep music, passwords, private notes and engine source in private storage before making a commit.

The file check is a PR safeguard. To enforce it before publishing, require it in the rule for `main` and require changes to go through pull requests.
