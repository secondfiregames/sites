(() => {
  "use strict";

  const form = document.getElementById("beta-form");
  const passwordInput = document.getElementById("beta-password");
  const submit = document.getElementById("beta-submit");
  const status = document.getElementById("beta-status");
  const encoder = new TextEncoder();
  const magic = encoder.encode("SFGMBE01");
  const saltEnd = magic.length + 16;
  const headerEnd = saltEnd + 12;

  function announce(message, error = false) {
    status.textContent = message;
    status.dataset.error = String(error);
  }

  if (!window.isSecureContext || !window.crypto?.subtle) {
    announce("Open this page over HTTPS in a browser that supports encrypted downloads.", true);
    return;
  }

  submit.disabled = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const passwordBytes = encoder.encode(passwordInput.value);
    passwordInput.value = "";
    submit.disabled = true;
    passwordInput.disabled = true;
    announce("Unlocking the Windows package…");

    try {
      const response = await fetch("beta-2.bin");
      if (!response.ok) throw new Error("The beta package could not be downloaded. Please try again.");
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length <= headerEnd + 16 || !magic.every((byte, index) => byte === bytes[index])) {
        throw new Error("The beta package could not be read. Please contact the studio.");
      }

      const passwordKey = await crypto.subtle.importKey("raw", passwordBytes, "PBKDF2", false, ["deriveKey"]);
      const key = await crypto.subtle.deriveKey({
        name: "PBKDF2",
        hash: "SHA-256",
        salt: bytes.subarray(magic.length, saltEnd),
        iterations: 600_000,
      }, passwordKey, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);

      let zip;
      try {
        zip = await crypto.subtle.decrypt({
          name: "AES-GCM",
          iv: bytes.subarray(saltEnd, headerEnd),
          additionalData: bytes.subarray(0, headerEnd),
        }, key, bytes.subarray(headerEnd));
      } catch {
        throw new Error("Could not unlock BETA 2. Check the password from the studio.");
      }

      const url = URL.createObjectURL(new Blob([zip], { type: "application/zip" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "MechBeat_AI_Windows_Beta_2.zip";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      announce("Download started. Extract the ZIP, then run INSTALL.bat and START.bat.");
    } catch (error) {
      announce(error.message || "The beta download could not be started.", true);
    } finally {
      passwordBytes.fill(0);
      passwordInput.disabled = false;
      submit.disabled = false;
    }
  });
})();
