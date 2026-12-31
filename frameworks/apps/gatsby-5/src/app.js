import * as React from "react";
import { Link } from "gatsby";
import { ThemeSpaceProvider, useThemeSpace } from "@themespace/react";

const Appearance = () => <output data-appearance>{useThemeSpace().appearance}</output>;

export const wrapPageElement = ({ element }) => (
  <>
    <nav>
      <Link to="/">Settings</Link> <Link to="/notes/">Notes</Link> <Appearance />
    </nav>
    {element}
  </>
);
export const wrapRootElement = ({ element }) => <ThemeSpaceProvider>{element}</ThemeSpaceProvider>;
