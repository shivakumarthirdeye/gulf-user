"use client";

import { useEffect } from "react";
import { installNumberInputGuard } from "@/utils/numberInputGuard.mjs";

export default function NumberInputGuard() {
  useEffect(() => installNumberInputGuard(document), []);
  return null;
}
