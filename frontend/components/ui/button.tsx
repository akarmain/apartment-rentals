"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive";
type ButtonSize = "default" | "sm" | "lg" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  default: "ui-button ui-button-default",
  secondary: "ui-button ui-button-secondary",
  outline: "ui-button ui-button-outline",
  ghost: "ui-button ui-button-ghost",
  destructive: "ui-button ui-button-destructive",
};

const sizeClasses: Record<ButtonSize, string> = {
  default: "ui-button-size-default",
  sm: "ui-button-size-sm",
  lg: "ui-button-size-lg",
  icon: "ui-button-size-icon",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => (
    <button
      className={cn(variantClasses[variant], sizeClasses[size], className)}
      ref={ref}
      {...props}
    />
  ),
);

Button.displayName = "Button";
