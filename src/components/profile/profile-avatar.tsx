"use client";

import Image from "next/image";
import { useState } from "react";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "VF";
  }

  const selectedParts = parts.length === 1 ? [parts[0]] : [parts[0], parts.at(-1)];
  return selectedParts
    .map((part) => part?.slice(0, 1) ?? "")
    .join("")
    .toLocaleUpperCase();
}

function isSafeImageSource(value: string | null) {
  if (!value) {
    return false;
  }

  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function ProfileAvatar({
  name,
  image,
  size = "large",
}: {
  name: string;
  image: string | null;
  size?: "compact" | "large";
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = isSafeImageSource(image) && !imageFailed;
  const isCompact = size === "compact";

  return (
    <div
      className={
        isCompact
          ? "relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-full)] border border-primary/30 bg-primary-soft font-heading text-xs font-bold text-primary"
          : "relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-full)] border border-primary/30 bg-primary-soft font-heading text-2xl font-bold text-primary sm:size-28"
      }
    >
      {showImage && image ? (
        <Image
          src={image}
          alt=""
          fill
          sizes={isCompact ? "36px" : "(min-width: 640px) 112px, 96px"}
          unoptimized
          className="object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
}
