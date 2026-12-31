import { AngularNodeAppEngine, createNodeRequestHandler, isMainModule, writeResponseToNodeResponse } from "@angular/ssr/node";
import express from "express";
import { join } from "node:path";

const app = express(),
  engine = new AngularNodeAppEngine();
app.use(express.static(join(import.meta.dirname, "../browser"), { index: false }));
app.use((request, response, next) => {
  engine
    .handle(request)
    .then((page) => (page ? writeResponseToNodeResponse(page, response) : next()))
    .catch(next);
});
if (isMainModule(import.meta.url)) app.listen(process.env["PORT"] || 4000);

export const reqHandler = createNodeRequestHandler(app);
