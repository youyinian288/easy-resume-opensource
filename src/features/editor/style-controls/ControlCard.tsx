import type React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/design-system/Card";

export interface ControlCardProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function ControlCard({
  icon: Icon,
  title,
  action,
  children,
}: ControlCardProps) {
  return (
    <Card className="border border-border bg-card shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-0">
        <CardTitle className="flex items-center gap-2 text-base font-medium">
          <Icon className="h-4 w-4 text-muted-foreground" />
          <span className="text-foreground">{title}</span>
        </CardTitle>
        {action && <div className="ml-auto">{action}</div>}
      </CardHeader>
      <CardContent className="p-4">{children}</CardContent>
    </Card>
  );
}
