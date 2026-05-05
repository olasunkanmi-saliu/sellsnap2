"use client";

import { useState, useCallback } from "react";
import { Check, Copy } from "lucide-react";

import styles from "./CopyToClipboard.module.css";

type CopyToClipboardProps = {
  text: string;
  label?: string;
};

export function CopyToClipboard({
  text,
  label = "Copy link",
}: CopyToClipboardProps): React.ReactElement {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // Fallback: select the text in a temporary input
      const input = document.createElement("input");
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      className={styles.button}
      aria-label={isCopied ? "Copied" : label}
    >
      {isCopied ? (
        <>
          <Check size={16} aria-hidden="true" /> Copied
        </>
      ) : (
        <>
          <Copy size={16} aria-hidden="true" /> {label}
        </>
      )}
    </button>
  );
}
