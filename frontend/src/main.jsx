
import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { store } from "./app/store";

import "bootstrap/dist/css/bootstrap.min.css";
import "react-toastify/dist/ReactToastify.css";
import "./index.css";

import { ToastContainer } from "react-toastify";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <Provider store={store}>
            <BrowserRouter>
                <App />

                <ToastContainer
                    position="top-right"
                    autoClose={3000}
                    theme="colored"
                    closeOnClick
                    pauseOnHover
                />
            </BrowserRouter>
        </Provider>
    </React.StrictMode>
);
