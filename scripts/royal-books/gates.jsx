// Entry of the gates gallery (build-gates.mjs). Not imported by the product.
import React from "react";
import { createRoot } from "react-dom/client";
import Gallery from "./gates/Gallery.jsx";
createRoot(document.getElementById("root")).render(<Gallery base="https://claude.ai/artifact/B97FkHpBHGKEkfN6suPp9x" />);
