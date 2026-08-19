"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function FavoriteButton({
  owner,
  name,
  initialFavorited,
  initialCount,
}: {
  owner: string;
  name: string;
  initialFavorited: boolean;
  initialCount: number;
}) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);

  async function toggle() {
    setPending(true);
    try {
      const res = await fetch(`/api/skills/${owner}/${name}/favorite`, { method: "POST" });
      if (res.ok) {
        const data = (await res.json()) as { favorited: boolean; count: number };
        setFavorited(data.favorited);
        setCount(data.count);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Button variant={favorited ? "default" : "outline"} size="sm" onClick={toggle} disabled={pending}>
      {favorited ? "已收藏" : "收藏"}（{count}）
    </Button>
  );
}
