import type { ChatTurn } from "@/lib/types";

/**
 * Secondary signature: an echo of the actual WhatsApp conversation. It keeps
 * the product's origin present — you *talk* to this ledger — and demonstrates
 * the parse → confirm loop without leaving the portal.
 */
export default function ChatEcho({ turns }: { turns: ChatTurn[] }) {
  return (
    <div className="chat">
      {turns.map((t, i) => (
        <div key={i} className={`bubble ${t.from}`}>
          {t.text}
          <span className="time">{t.time}</span>
        </div>
      ))}
    </div>
  );
}
