import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import "./index.css";

// Remarque : pas de <React.StrictMode> ici. En dev, StrictMode double-monte
// les composants pour détecter les effets de bord, ce qui casse Leaflet
// (react-leaflet) : la carte tente de s'initialiser deux fois sur le même
// conteneur DOM et reste vide, sans erreur visible. C'est un problème connu
// de react-leaflet, pas un bug de notre code.
ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
