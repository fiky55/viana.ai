import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VIANA AI — Personal Creative Studio",
  description: "Personal AI studio for chat, image, video and prompt projects."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
