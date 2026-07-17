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
            background: "#080c11f1",
            color: "#fff",
            fontSize: "13.5px",
            borderRadius: "10px",
          },
          success: {
            iconTheme: { primary: "#16a34a", secondary: "#fff" },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>,
);
