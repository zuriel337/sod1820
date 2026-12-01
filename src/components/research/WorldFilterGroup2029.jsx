import React from "react";
import { createPortal } from "react-dom";

export default function WorldFilterGroup2029({ target, label, children }) {
  const group = <fieldset className="sod29-world-drawer-group">
    <legend>{label}</legend>
    {children}
  </fieldset>;
  return target ? createPortal(group, target) : group;
}
