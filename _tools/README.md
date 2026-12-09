# Closed beta package

Generate the encrypted download from a tested MechBeat Windows ZIP with Python 3.11+ and `cryptography` installed.

```bash
python _tools/pack_beta.py path/to/MechBeat_AI_Windows.zip ai/beta-2.bin --new-password-file /private/path/mechbeat-beta-password.txt
```

Share the generated password privately with invited testers. Keep password files and the unencrypted ZIP outside the site repository. Update the package filename in `js/mechbeat-beta.js` when shipping a new beta. Use a fresh password for a new test group.

The page uses Web Crypto over HTTPS to decrypt the package locally. Download traffic contains only the encrypted package. The password protects the package and grants anyone holding it the ability to copy the unlocked ZIP. Account-based access and revocation will need a separate service.
