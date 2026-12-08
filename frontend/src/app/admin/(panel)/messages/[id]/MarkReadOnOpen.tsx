"use client";

import { useEffect } from "react";
import { setReadAction } from "../actions";

/** Marks the message read once the admin has actually opened it (not during server render). */
export function MarkReadOnOpen({ id }: { id: string }) {
  useEffect(() => {
    void setReadAction(id, true);
  }, [id]);
  return null;
}
