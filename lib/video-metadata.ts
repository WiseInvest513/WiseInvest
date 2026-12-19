import type { Metadata } from "next";
import { genVideoUid, videoRoutes } from "./public-videos";

export async function videoMetadata({ params }: { params: Promise<{ uid: string }> }): Promise<Metadata> {
  const { uid } = await params;
  const video = videoRoutes.find(item => genVideoUid(item.id) === uid);
  if (!video) return { robots: { index: false }, alternates: { canonical: null }, openGraph: null };
  const url = `/videos/${uid}`;
  return { ...("youtubeLink" in video ? {} : { robots: { index: false } }), title: video.title, alternates: { canonical: url }, openGraph: { title: video.title, url } };
}
