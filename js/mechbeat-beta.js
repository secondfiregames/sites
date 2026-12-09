(() => {
  "use strict";

  const form = document.getElementById("beta-form");
  const passwordInput = document.getElementById("beta-password");
  const submit = document.getElementById("beta-submit");
  const status = document.getElementById("beta-status");
  const intro = document.getElementById("main");
  const studio = document.getElementById("beta-studio");
  const frame = document.getElementById("studio-frame");
  const lock = document.getElementById("beta-lock");
  const studioUrls = [];
  let unlock;
  const encoder = new TextEncoder();
  const magic = encoder.encode("SFGMBE01");
  const saltEnd = magic.length + 16;
  const headerEnd = saltEnd + 12;

  function announce(message, error = false) {
    status.textContent = message;
    status.dataset.error = String(error);
  }

  function releaseStudio() {
    frame.removeAttribute("src");
    for (const url of studioUrls.splice(0)) URL.revokeObjectURL(url);
  }

  function showStudio(bundle) {
    const assets = [
      ["CSS", "css", "text/css"], ["RUNTIME", "runtime", "text/javascript"],
      ["PREVIEW", "preview", "text/javascript"], ["APP", "app", "text/javascript"],
    ];
    if (bundle.version !== 1 || typeof bundle.html !== "string"
        || assets.some(([, key]) => typeof bundle[key] !== "string")) {
      throw new Error("The studio package could not be read. Please contact the studio.");
    }
    let html = bundle.html;
    for (const [slot, key, type] of assets) {
      const runtimeUrl = new URL("runtime/0.27.7/", document.baseURI);
      const source = slot === "RUNTIME"
        ? "window.MECHBEAT_RUNTIME_URL = " + JSON.stringify(runtimeUrl.href) + ";\n" + bundle[key]
        : bundle[key];
      const url = URL.createObjectURL(new Blob([source], { type }));
      studioUrls.push(url);
      html = html.replace("__MECHBEAT_" + slot + "__", url);
    }
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    studioUrls.push(url);
    frame.src = url;
    intro.hidden = true;
    studio.hidden = false;
    document.querySelector(".skip").href = "#beta-studio";
    lock.focus();
  }

  function lockStudio() {
    unlock?.abort();
    unlock = null;
    passwordInput.value = "";
    releaseStudio();
    studio.hidden = true;
    intro.hidden = false;
    document.querySelector(".skip").href = "#main";
    announce("");
    passwordInput.disabled = false;
    submit.disabled = !window.isSecureContext || !window.crypto?.subtle;
  }

  window.addEventListener("pagehide", lockStudio);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) lockStudio();
  });
  lock.addEventListener("click", () => {
    if (!window.confirm("Lock the studio? Export any charts you want to keep before closing.")) return;
    lockStudio();
    passwordInput.focus();
  });

  if (!window.isSecureContext || !window.crypto?.subtle) {
    announce("Open this page over HTTPS in a current browser to use the studio.", true);
    return;
  }

  submit.disabled = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const request = new AbortController();
    unlock = request;
    const passwordBytes = encoder.encode(passwordInput.value);
    passwordInput.value = "";
    submit.disabled = true;
    passwordInput.disabled = true;
    announce("Opening the browser studio…");

    try {
      const response = await fetch("studio-beta-2.bin", {
        credentials: "omit", redirect: "error", signal: request.signal,
      });
      if (!response.ok) throw new Error("The studio package could not be loaded. Please try again.");
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length <= headerEnd + 16 || !magic.every((byte, index) => byte === bytes[index])) {
        throw new Error("The studio package could not be read. Please contact the studio.");
      }

      const passwordKey = await crypto.subtle.importKey("raw", passwordBytes, "PBKDF2", false, ["deriveKey"]);
      const key = await crypto.subtle.deriveKey({
        name: "PBKDF2",
        hash: "SHA-256",
        salt: bytes.subarray(magic.length, saltEnd),
        iterations: 600_000,
      }, passwordKey, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);

      let decrypted;
      try {
        decrypted = await crypto.subtle.decrypt({
          name: "AES-GCM",
          iv: bytes.subarray(saltEnd, headerEnd),
          additionalData: bytes.subarray(0, headerEnd),
        }, key, bytes.subarray(headerEnd));
      } catch {
        throw new Error("Could not unlock BETA 2. Check the password from the studio.");
      }

      const plaintext = new Uint8Array(decrypted);
      try {
        if (!request.signal.aborted) {
          showStudio(JSON.parse(new TextDecoder().decode(plaintext)));
          announce("");
        }
      } finally {
        plaintext.fill(0);
      }
    } catch (error) {
      if (!request.signal.aborted) {
        releaseStudio();
        announce(error.message || "The browser studio could not be opened.", true);
      }
    } finally {
      passwordBytes.fill(0);
      if (unlock === request) {
        unlock = null;
        passwordInput.disabled = false;
        submit.disabled = false;
      }
    }
  });
})();
