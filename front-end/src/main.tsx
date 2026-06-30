
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";

  window.onerror = function(msg, url, line, col, error) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:black;color:#ff4444;z-index:10000;padding:20px;font-family:monospace;white-space:pre-wrap;overflow:auto;';
    errorDiv.innerHTML = `
      <h2 style="color:white;margin-bottom:10px;">🔴 Runtime Error</h2>
      <p><strong>Message:</strong> ${msg}</p>
      <p><strong>Location:</strong> ${url}:${line}:${col}</p>
      <hr style="border:0;border-top:1px solid #333;margin:15px 0;" />
      <pre style="font-size:12px;">${error && error.stack ? error.stack : 'No stack trace available'}</pre>
      <button onclick="window.location.reload()" style="margin-top:20px;padding:10px 20px;background:#333;color:white;border:0;border-radius:5px;">Reload App</button>
    `;
    document.body.appendChild(errorDiv);
  };
  import { OfflineOverlay } from "./app/components/OfflineOverlay";

  createRoot(document.getElementById("root")!).render(
    <>
      <OfflineOverlay />
      <App />
    </>
  );