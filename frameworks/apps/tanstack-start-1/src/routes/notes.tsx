import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/notes")({ component: () => <p>Trains leave at 9:12.</p> });
