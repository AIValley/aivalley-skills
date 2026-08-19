"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export interface InstallCommandItem {
  label: string;
  command: string;
}

export function InstallCommands({ commands }: { commands: InstallCommandItem[] }) {
  const [copied, setCopied] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      {commands.map((c, i) => (
        <div key={i} className="overflow-hidden rounded-md border">
          <div className="flex items-center justify-between border-b bg-secondary/50 px-3 py-1.5">
            <span className="text-xs text-muted-foreground">{c.label}</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                void navigator.clipboard.writeText(c.command);
                setCopied(i);
                setTimeout(() => setCopied(null), 1500);
              }}
            >
              {copied === i ? "已复制" : "复制"}
            </Button>
          </div>
          <pre className="overflow-x-auto p-3 text-xs">
            <code>{c.command}</code>
          </pre>
        </div>
      ))}
    </div>
  );
}
