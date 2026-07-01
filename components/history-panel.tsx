"use client";

import { Download, RefreshCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { HistoryItem } from "@/types/report";
import { formatDate } from "@/lib/utils";

interface HistoryPanelProps {
  items: HistoryItem[];
  onResearch: (email: string) => void;
  onDelete: (id: string) => void;
  onExport: () => void;
}

export function HistoryPanel({ items, onResearch, onDelete, onExport }: HistoryPanelProps) {
  return (
    <Card className="bg-card/75">
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle>Recent Searches</CardTitle>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onExport}
          disabled={items.length === 0}
          aria-label="Export history"
          title="Export history"
        >
          <Download />
        </Button>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm leading-6 text-muted-foreground">Previous lookups will appear here.</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="grid gap-3 rounded-lg border border-border bg-secondary/35 p-3 sm:grid-cols-[1fr_auto]"
              >
                <button type="button" className="min-w-0 text-left" onClick={() => onResearch(item.email)}>
                  <p className="break-all text-sm font-medium hover:text-primary">{item.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.domain} / {item.confidence}/100 / {formatDate(item.queriedAt)}
                  </p>
                </button>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => onResearch(item.email)}
                    aria-label="Run search again"
                    title="Run search again"
                  >
                    <RefreshCcw />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete(item.id)}
                    aria-label="Delete search"
                    title="Delete search"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
