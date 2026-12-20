
import { useEffect, useState } from "react";

export default function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const checkInstalled = () => {
      if (
        window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone
      ) {
        setInstalled(true);
      }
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
      alert("Fur menu-ga Chrome (⋮), kadib dooro Install app ama Add to Home screen.");
      return;
    }

    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  if (installed) return null;

  return (
    <button
      onClick={installApp}
      style={{
        background: "#087443",
        color: "white",
        padding: "12px 22px",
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
