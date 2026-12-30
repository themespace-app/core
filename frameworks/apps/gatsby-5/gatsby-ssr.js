import * as React from "react";
import { themeScript } from "@themespace/react/core";

export { wrapPageElement, wrapRootElement } from "./src/app";

export const onRenderBody = ({ setHeadComponents, setBodyAttributes }) => {
  setHeadComponents([<script key="theme" dangerouslySetInnerHTML={{ __html: themeScript() }} />]);
  setBodyAttributes({ style: { background: "var(--background)", color: "var(--foreground)" } });
};
