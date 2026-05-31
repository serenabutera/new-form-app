import React from "react";
import { createRoot } from "react-dom/client";
import HabitTracker from "./HabitTracker.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HabitTracker />
  </React.StrictMode>
);
