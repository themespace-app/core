import type { ReactNode } from "react";
import { Link } from "waku";
import { Appearance, Providers } from "../providers";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <nav>
        <Link to="/">Settings</Link> <Link to="/notes">Notes</Link> <Appearance />
      </nav>
      {children}
    </Providers>
  );
}
