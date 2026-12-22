"use client";

import { createElement, forwardRef, useEffect, useImperativeHandle, useRef, type HTMLAttributes } from "react";
import { missme } from "./core.js";
import type { MissMe as Handle, MissMeOptions } from "./types.js";

export type MissMeProps = MissMeOptions & HTMLAttributes<HTMLDivElement>;

export const MissMe = forwardRef<HTMLDivElement, MissMeProps>(function MissMe(props, ref) {
  const { since, onClean, stages, intensity, theme, disabled, rub, label, children, ...rest } = props;
  const box = useRef<HTMLDivElement>(null);
  const handle = useRef<Handle | null>(null);
  const options = { since, stages, intensity, theme, disabled, rub, label };
  const latest = useRef({ options, onClean });
  latest.current = { options, onClean };
  useImperativeHandle(ref, () => box.current!, []);

  useEffect(() => {
    if (!box.current) return;
    handle.current = missme(box.current, { ...latest.current.options, onClean: () => latest.current.onClean?.() });
    return () => {
      handle.current?.destroy();
      handle.current = null;
    };
  }, []);

  const time = since instanceof Date ? since.getTime() : since;
  useEffect(() => {
    handle.current?.update(latest.current.options);
  }, [time, String(stages), intensity, theme, disabled, rub, typeof label === "function" ? "function" : label]);

  return createElement("div", { ...rest, ref: box }, children);
});
