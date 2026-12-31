import { createFileRoute } from "@tanstack/react-router";
import { AppearancePanel } from "@themespace/react";

export const Route = createFileRoute("/")({ component: () => <AppearancePanel /> });
