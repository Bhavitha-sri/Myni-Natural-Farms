import { useEffect, useState } from "react";
import { api } from "../api/client";
export function useFetch<T = any>(path: string) {
  const [data, setData] = useState<T | null>(null); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  useEffect(() => { setLoading(true); setError(""); api<T>(path).then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, [path]);
  return { data, error, loading };
}
