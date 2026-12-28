"use client";

import { ImagePlus } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { setPicture } from "@/lib/store";

const WIDTH = 1000;
const HEIGHT = 435;

/** Cuts the picture to the shape of the billboard and keeps it small, because preview storage is small. */
async function fit(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.max(WIDTH / image.width, HEIGHT / image.height);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const [w, h] = [image.width * scale, image.height * scale];
  const brush = canvas.getContext("2d")!;
  brush.fillStyle = "#ffffff";
  brush.fillRect(0, 0, WIDTH, HEIGHT);
  brush.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

export function PictureButton({ campaign, has }: { campaign: string; has: boolean }) {
  const [error, setError] = useState<string | null>(null);
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      setError(setPicture(campaign, await fit(file)) ? null : "There is no room left in this browser for more pictures.");
    } catch {
      setError("We could not open that file. Choose a JPG or PNG picture.");
    }
    input.value = "";
  }
  return (
    <>
      <label className="picture-button"><ImagePlus size={16} aria-hidden />{has ? "Change picture" : "Add its picture"}<input className="sr-only" type="file" accept="image/*" onChange={choose} /></label>
      {error && <span className="bad" role="alert">{error}</span>}
    </>
  );
}
