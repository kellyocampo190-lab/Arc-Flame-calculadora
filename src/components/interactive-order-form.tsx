"use client";

import { type ComponentProps, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

// Both forms calculate prices in React. Enable input only when those handlers are ready.
export function InteractiveOrderForm({ children, className, ...props }: ComponentProps<"form">) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  return (
    <form {...props} aria-busy={!ready}>
      <fieldset disabled={!ready} className={className}>
        {children}
      </fieldset>
    </form>
  );
}
