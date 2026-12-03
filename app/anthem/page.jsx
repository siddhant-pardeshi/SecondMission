import AnthemShowcase from "@/components/AnthemShowcase";
import { ALT_TEXT } from "@/lib/anthemStory";

/* /anthem — the anthem's own address, so it can be linked and shared on its
   own. Static metadata only: no fetch, no API, no key. */

const SITE = "https://secondmission.vercel.app";
const OG_ALT = ALT_TEXT.social;
const DESCRIPTION =
  "The SecondMission anthem: an original 60-second song and animation — your service skills, translated. Privacy Guard, voice in English, Hindi and Marathi, the Skill Passport, the Opportunity War Room and Mission Control. Captions included. Built by Siddhant Pardeshi.";

export const metadata = {
  metadataBase: new URL(SITE),
  title: "The Anthem — Skills to Careers | SecondMission",
  description: DESCRIPTION,
  alternates: { canonical: "/anthem" },
  openGraph: {
    type: "video.other",
    siteName: "SecondMission",
    title: "The SecondMission Anthem — Skills to Careers",
    description: "An original 60-second song and animation: your service skills, translated. Captions included.",
    url: "/anthem",
    images: [{ url: "/anthem/anthem-og.jpg", width: 1200, height: 630, alt: OG_ALT }],
    videos: [
      {
        url: SITE + "/anthem/anthem-vertical.mp4",
        type: "video/mp4",
        width: 1080,
        height: 1920,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The SecondMission Anthem — Skills to Careers",
    description: "An original 60-second song and animation: your service skills, translated.",
    images: [{ url: "/anthem/anthem-og.jpg", alt: OG_ALT }],
  },
};

/* structured data so search engines can show the song as a video */
const videoObject = {
  "@context": "https://schema.org",
  "@type": "VideoObject",
  name: "SecondMission — Skills to Careers (The Anthem)",
  description: DESCRIPTION,
  thumbnailUrl: SITE + "/anthem/anthem-og.jpg",
  uploadDate: "2026-12-03",
  duration: "PT60S",
  contentUrl: SITE + "/anthem/anthem-vertical.mp4",
  embedUrl: SITE + "/anthem",
  creator: { "@type": "Person", name: "Siddhant Pardeshi" },
  productionCompany: { "@type": "Organization", name: "SecondMission" },
  inLanguage: ["en", "hi", "mr"],
  subtitleLanguage: "en",
  keywords: "SecondMission, anthem, veterans, skills to careers, Pune Hacks 2026",
};

export default function AnthemPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoObject) }} />
      <AnthemShowcase />
    </>
  );
}
