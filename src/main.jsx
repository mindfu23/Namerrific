import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { WordProvider } from "./context/WordContext";
import "./App.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <WordProvider>
      <App />
    </WordProvider>
  </React.StrictMode>
);
