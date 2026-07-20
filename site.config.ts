import { parseSiteConfig } from "./src/lib/config";

export const siteConfig = parseSiteConfig({
  title: "Komoribi Notes",
  description: "记录 Linux、嵌入式开发与 AI 的学习和实践",
  author: "Komoribi",
  siteUrl: "https://komorebi-s-blog-dpfeoudxcxe7.edgeone.dev",
  background: {
    image: "/backgrounds/blog-background.png",
    position: {
      desktop: "center 44%",
      mobile: "58% center",
    },
    overlayOpacity: 0.5,
    panelOpacity: 0.84,
    blurPx: 18,
  },
});
