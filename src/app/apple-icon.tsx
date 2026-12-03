import { globeIconResponse } from "@/lib/globe/icons";

// The phone home-screen icon, drawn from src/lib/globe/config.json.
export const dynamic = "force-static";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return globeIconResponse(size.width, { preset: "full", fill: 0.78 });
}
