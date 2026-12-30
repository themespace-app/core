import { render } from "svelte/server";
import App from "./App.svelte";

export const server = () => render(App).body;
