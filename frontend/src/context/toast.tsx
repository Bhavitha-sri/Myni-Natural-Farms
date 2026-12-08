import { createContext, useContext, useState, useCallback, ReactNode } from "react";
const Ctx = createContext<(m: string) => void>(() => {});
export const useToast = () => useContext(Ctx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<{ id: number; msg: string }[]>([]);
  const push = useCallback((msg: string) => { const id = Date.now() + Math.random(); setList((l) => [...l, { id, msg }]); setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 2500); }, []);
  return <Ctx.Provider value={push}>{children}<div className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 space-y-2">{list.map((t) => <div key={t.id} className="rounded-full bg-forest px-4 py-2 text-sm text-white shadow-lg">{t.msg}</div>)}</div></Ctx.Provider>;
}
