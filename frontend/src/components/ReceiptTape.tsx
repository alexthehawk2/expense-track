import type { Expense } from "@/lib/types";
import { num, shortDate } from "@/lib/format";

/**
 * Signature element: a continuous receipt "tape". Merchant on the left, a dotted
 * leader, a right-aligned monospaced amount, a category color tick — finished
 * with a perforated total and a printed barcode. This is the one place the
 * design spends its boldness; everything around it stays quiet.
 */
export default function ReceiptTape({
  items,
  title = "Today's tape",
  place = "LEDGER · WHATSAPP",
}: {
  items: Expense[];
  title?: string;
  place?: string;
}) {
  const total = items.reduce((s, e) => s + e.amount, 0);
  return (
    <div className="tape">
      <div className="tape-head">
        <span className="h2">{title}</span>
        <span className="place">{place}</span>
      </div>

      {items.map((e) => (
        <div className="tape-row" key={e.id}>
          <span className="tick" style={{ background: e.categoryColor }} />
          <span>
            <span className="tape-name">{e.merchant ?? e.category}</span>
            <span className="tape-sub">
              {"  "}
              {e.category} · {shortDate(e.spentAt)}
            </span>
          </span>
          <span className="leader" aria-hidden />
          <span className="tape-amt">{num(e.amount)}</span>
        </div>
      ))}

      <div className="tape-total">
        <span className="label">Total · {items.length} items</span>
        <span className="amount">₹{num(total)}</span>
      </div>
      <div className="barcode" aria-hidden />
    </div>
  );
}
