"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { HistoryItem, LookupReport } from "@/types/report";

const storageKey = "email-footprint-finder:history";
const maxItems = 12;

function toHistoryItem(report: LookupReport): HistoryItem {
  return {
    id: report.id,
    email: report.email,
    domain: report.domain.domainName,
    confidence: report.confidence.score,
    queriedAt: report.queriedAt,
    report
  };
}

export function useLocalHistory() {
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        setItems(JSON.parse(raw) as HistoryItem[]);
      }
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items]);

  const addReport = useCallback((report: LookupReport) => {
    setItems((current) => {
      const next = [toHistoryItem(report), ...current.filter((item) => item.email !== report.email)];
      return next.slice(0, maxItems);
    });
  }, []);

  const remove = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
  }, []);

  const suggestions = useMemo(() => items.map((item) => item.email), [items]);

  return {
    items,
    suggestions,
    addReport,
    remove,
    clear
  };
}
