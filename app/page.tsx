"use client";

import { useEffect } from "react";
import AppShell from "@/components/AppShell";
import { installErrorMonitor } from "@/lib/errorMonitor";

installErrorMonitor();

export default function Page() {
  useEffect(() => {
    installErrorMonitor();
  }, []);
  return <AppShell />;
}
