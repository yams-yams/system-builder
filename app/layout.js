import "./globals.css";

export const metadata = {
  title: "System Builder",
  description: "Design software infrastructure by placing and connecting components.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
