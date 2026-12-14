export const business = {
  name: "MULTIMEDIA",
  email: "",
  phone: "+961 76 987 697",
  instagram: "https://www.instagram.com/multimedia_lb",
  facebook: "https://www.facebook.com/multimedia.leb/",
};
export const whatsappUrl = "https://wa.me/" + business.phone.replace(/\D/g, "");
export const num = (i: number) => String(i).padStart(2, "0");
export const services = [
  [
    "Commercial Production",
    "commercial",
    "Outdoor production camera filming a vocalist and musicians.",
    "Creative commercial videos crafted to capture attention, strengthen brand identity, and inspire action.",
  ],
  [
    "Social Media Content",
    "social",
    "A presenter recording vertical content under studio lights.",
    "Fast, engaging, platform-optimized content designed to increase reach and audience engagement.",
  ],
  [
    "Live Broadcasting and Streaming",
    "broadcast",
    "Broadcast camera overlooking a conference stage and audience.",
    "High-definition live broadcasting that brings your events and occasions seamlessly to your audience in real time.",
  ],
  [
    "Event Coverage",
    "events",
    "A telephoto camera framing a speaker at an indoor event.",
    "High-quality event filming and photography that preserve every important moment in cinematic detail.",
  ],
].map(([title, image, alt, description], i) => ({
  id: num(i + 1),
  title,
  description,
  posterUrl: "/services/" + image + ".jpg",
  alt,
  focusX: image === "broadcast" ? 0.6 : image === "commercial" ? 0.62 : 0.5,
  accentColor: "#93c9e7",
  videoUrl: "",
}));
export const projects = [
  [
    "DVGMYXwiFVi",
    "Pediatrician",
    "Social Media Content",
    "dr.nadawehbe_clinic",
    "#a8d8fb",
  ],
  [
    "Dd1q39dOsBK",
    "General Surgery",
    "Social Media Content",
    "dralaahaydar",
    "#99dfda",
  ],
  ["DcMdbBhO7W8", "Robotics", "Social Media Content", "robokids.lb", "#f4ba76"],
  [
    "Dg0NrduowbH",
    "Physiotherapy & Breastfeeding Specialist",
    "Social Media Content",
    "khotwa_with_maryam",
    "#eebdd1",
  ],
].map(([reelId, title, category, account, accentColor], i) => ({
  id: num(i + 1),
  title,
  category,
  account,
  accentColor,
  reelUrl: "https://www.instagram.com/reel/" + reelId + "/",
  videoUrl: "/reels/" + reelId + ".mp4",
  posterUrl: "/reels/" + reelId + ".jpg",
}));
export const cameraClips = [
  ["Photo Session", "DdRt4TTNkg6"],
  ["Live Streaming", "DdhSu68tqNE"],
  ["Before & After", "before-after"],
].map(([title, id]) => ({
  title,
  videoUrl: "/reels/" + id + ".mp4",
  posterUrl: "/reels/" + id + ".jpg",
  reelUrl:
    id === "before-after" ? "" : "https://www.instagram.com/reel/" + id + "/",
}));
export type Project = (typeof projects)[number];
export const gallery = [...services, ...projects];
export type Slide = (typeof gallery)[number];
export const count = gallery.length,
  cameraChapter = count + 1,
  end = cameraChapter + cameraClips.length;
export const motion = { position: 0 };
export const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
