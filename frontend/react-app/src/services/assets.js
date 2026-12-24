
const imageFiles = import.meta.glob("../../../assets/images/*", {
  eager: true,
  query: "?url",
  import: "default"
});

const imageUrls = new Map(
  Object.entries(imageFiles).map(([filePath, url]) => [
    decodeURIComponent(filePath.split("/").pop()),
    url
  ])
);

export function imagePath(path, fallback = "hero-cherry-tart.jpg") {
  const value = String(path || fallback || "").trim();

  if (!value) return "";

  if (/^(https?:|data:|\/)/i.test(value)) return value;

  const filename = decodeURIComponent(value.split("/").pop());

  return imageUrls.get(filename) || imageUrls.get(fallback) || "";
}
