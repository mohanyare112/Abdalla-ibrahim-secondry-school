
import { useEffect, useState } from "react";

export default function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const checkInstalled = () => {
      setInstalled(
        window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true
      );
    };

    const handlePrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    checkInstalled();

    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);
  const installApp = async () => {
    if (!installPrompt) {
      alert(
        "Si aad u rakibto app-ka, fur Chrome menu-ga (⋮), kadib dooro Install app."
      );
      return;
    }


    await installPrompt.prompt();

    const result = await installPrompt.userChoice;

    if (result.outcome === "accepted") {
      setInstalled(true);
    }

    setInstallPrompt(null);
  };

  if (installed) return null;

  return (
    <button
      onClick={installApp}
      style={{
        background: "#087443",
        color: "#fff",
        padding: "13px 22px",
        border: "none",
        borderRadius: "10px",
        fontWeight: "bold",
        fontSize: "15px",
        cursor: "pointer"
      }}
    >
      ↓ Install App
    </button>
  );
}
