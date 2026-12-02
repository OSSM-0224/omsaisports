import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import App from "./App";
import { ThemeProvider } from "./components/theme/ThemeProvider";
import TopstitchTransition from "./components/theme/TopstitchTransition";
import "./styles.css";
import "./night-atelier.css";
import "./topstitch.css";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><ThemeProvider><TopstitchTransition /><MotionConfig reducedMotion="user"><BrowserRouter><App /></BrowserRouter></MotionConfig></ThemeProvider></React.StrictMode>
);
