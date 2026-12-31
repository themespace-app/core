import { mount } from "svelte";
import "@themespace/svelte/styles.css";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
