import type { AppProps } from "next/app";
import Link from "next/link";
import { ThemeSpaceProvider, useThemeSpace } from "@themespace/react";
import "@themespace/react/styles.css";

const Appearance = () => <output data-appearance>{useThemeSpace().appearance}</output>;

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ThemeSpaceProvider>
      <nav>
        <Link href="/">Settings</Link> <Link href="/notes">Notes</Link> <Appearance />
      </nav>
      <Component {...pageProps} />
    </ThemeSpaceProvider>
  );
}
