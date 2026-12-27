import React from "react";
import { createRoot } from "react-dom/client";
import "./simple.css";
import App from "./App.jsx";

const hot = window.claude?.hot;
const start = (data) => createRoot(document.getElementById("root")).render(<App restored={data || {}} />);
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
