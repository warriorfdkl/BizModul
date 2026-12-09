import { create } from "qrcode";

export function makeQrData(value: string) {
  const { modules } = create(value, { errorCorrectionLevel: "M" });
  const size = modules.size;
  const path = Array.from(modules.data, (dark, index) =>
    dark ? `M${index % size} ${Math.floor(index / size)}h1v1h-1z` : "",
  ).join("");

  return { path, size };
}
