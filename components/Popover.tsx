"use client";
import { useEffect, useRef, useState } from "react";

type PopoverProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  width?: number | string;
  maxHeight?: number | string;
};

export default function Popover({ open, onClose, title, children, width = 900, maxHeight = "90vh" }: PopoverProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(open);
  const [show, setShow] = useState(open);

  // Handle mount/unmount with animation
  useEffect(() => {
    if (open) {
      setMounted(true);
      // next frame to allow CSS transition
      const id = requestAnimationFrame(() => setShow(true));
      return () => cancelAnimationFrame(id);
    } else {
      // start exit animation
      setShow(false);
    }
  }, [open]);

  // After exit transition ends, unmount DOM
  useEffect(() => {
    if (!mounted) return;
    const el = ref.current;
    if (!el) return;
    const onEnd = (e: TransitionEvent) => {
      if (!show && e.propertyName === "opacity") {
        setMounted(false);
      }
    };
    el.addEventListener("transitionend", onEnd);
    return () => el.removeEventListener("transitionend", onEnd);
  }, [mounted, show]);

  // Global esc handler
  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    // lock background scroll while mounted
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [mounted, onClose]);

  // Click outside to close
  useEffect(() => {
    if (!mounted) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [mounted, onClose]);

  if (!mounted) return null;

  return (
    <div className={`modal-backdrop ${show ? "show" : ""}`}>
      <div
        className={`modal ${show ? "show" : ""}`}
        ref={ref}
        style={{ width, maxHeight }}
      >
        <div className="modal-header">
          <strong>{title}</strong>
          <button className="ghost" onClick={onClose} aria-label="Close">Close</button>
        </div>
        <div className="modal-body">
          {children}
        </div>
      </div>
    </div>
  );
}
