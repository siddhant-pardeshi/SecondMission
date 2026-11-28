import "./globals.css";

export const metadata = {
  title: "SecondMission — Service skills, translated",
  description:
    "Converts military service experience into civilian competencies, resumes and verified opportunity matches. Privacy Guard redacts operational details before any AI processing. Built at Pune Hacks 2026 (PS 08).",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
