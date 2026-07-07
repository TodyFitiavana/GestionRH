import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#0f1e35",
            color: "#fff",
            fontSize: "13.5px",
            borderRadius: "10px",
          },
          success: {
            iconTheme: { primary: "#c8972a", secondary: "#fff" },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>,
);
