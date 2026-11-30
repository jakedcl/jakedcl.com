import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

export const revalidate = 60;

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default async function AppleIcon() {
  const file = await readFile(
    join(process.cwd(), "public/favicon/globe-512.png"),
  );
  const src = `data:image/png;base64,${file.toString("base64")}`;
  const inner = Math.round(size.width * 0.78);

  return new ImageResponse(
    (
      <div
        style={{
          background: "#f6f3ec",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <img
          alt=""
          src={src}
          width={inner}
          height={inner}
          style={{ objectFit: "contain" }}
        />
      </div>
    ),
    size,
  );
}