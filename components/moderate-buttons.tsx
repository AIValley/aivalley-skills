"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ModerateButtons({ skillId }: { skillId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function act(action: "APPROVE" | "REJECT") {
    setPending(true);
    try {
      await fetch(`/api/admin/skills/${skillId}/moderate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
    } finally {
      setPending(false);
      router.refresh();
    }
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" disabled={pending} onClick={() => act("APPROVE")}>
        通过
      </Button>
      <Button size="sm" variant="destructive" disabled={pending} onClick={() => act("REJECT")}>
        驳回
      </Button>
    </div>
  );
}
