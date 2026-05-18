import { ReactNode } from "react";
import { ConsoleAppLayout } from "@/components/console/console-app-layout";

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return <ConsoleAppLayout>{children}</ConsoleAppLayout>;
}
