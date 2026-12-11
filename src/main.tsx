import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/error-boundary";
import { Confirmacoes } from "./components/confirmar";
import { iniciarApp } from "./lib/instalar-app";
// Fontes servidas pelo próprio site (nada é pedido ao Google Fonts: sem envio do IP do visitante a terceiros)
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import "./styles.css";

// Antes de montar: o pedido de instalação do Android pode chegar logo no carregamento
iniciarApp();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
      <Confirmacoes />
    </ErrorBoundary>
  </StrictMode>,
);
