import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { PwaProvider } from "./context/PwaContext.jsx";
import { store } from "./store/store.js";
import "./styles/index.css";

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController && !refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });

  window.addEventListener("load", () => {
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;
    navigator.serviceWorker
      .register(swUrl)
      .then((reg) => reg.update())
      .catch(() => {
        // Service Worker registration failed
      });
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <AuthProvider>
        <PwaProvider>
          <App />
        </PwaProvider>
      </AuthProvider>
    </Provider>
  </StrictMode>
);
