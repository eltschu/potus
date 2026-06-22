import { PresidentialSeal } from "@/components/PresidentialSeal";

/**
 * Formal full-text rendering of a bill / signed law. Used by both
 * SignLawDialog (pending) and CongressDialog (historical view).
 */
export function LawDocument({ bill, campaign, footer }: { bill: any; campaign: any; footer?: React.ReactNode }) {
  if (!bill) return null;
  const fx = bill.effects || {};
  const fxEntries = Object.entries(fx).filter(([, v]) => Number(v) !== 0);
  const status = bill.status;
  const statusLabel =
    status === "pending_signature" ? "AWAITING PRESIDENTIAL SIGNATURE" :
    status === "signed" ? `SIGNED INTO LAW — WEEK ${bill.week_resolved || bill.week_proposed}` :
    status === "vetoed" ? `VETOED BY THE PRESIDENT — WEEK ${bill.week_resolved}` :
    status === "overridden" ? `VETO OVERRIDDEN BY CONGRESS — WEEK ${bill.week_resolved}` :
    status === "failed_house" ? `FAILED IN THE HOUSE — WEEK ${bill.week_resolved || bill.week_proposed}` :
    status === "failed_senate" ? `FAILED IN THE SENATE — WEEK ${bill.week_resolved || bill.week_proposed}` :
    String(status || "").replace(/_/g, " ").toUpperCase();
  const houseTotal = bill.house_yea + bill.house_nay;
  const senateTotal = bill.senate_yea + bill.senate_nay;
  return (
    <div className="relative p-8 sm:p-10 bg-[hsl(38,38%,94%)]" style={{
      backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 27px, hsl(38 18% 80% / 0.25) 27px, hsl(38 18% 80% / 0.25) 28px)",
    }}>
      <div className="absolute top-3 left-3 right-3 bottom-3 border border-[hsl(220,55%,18%)]/30 pointer-events-none" />
      <div className="absolute top-5 left-5 right-5 bottom-5 border border-[hsl(220,55%,18%)]/15 pointer-events-none" />
      <div className="relative space-y-5">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-1"><PresidentialSeal className="w-14 h-14" /></div>
          <div className="text-[10px] uppercase tracking-[0.45em] text-[hsl(220,35%,12%)]/70">
            {campaign?.country === "GB" ? "Parliament of the United Kingdom" : "One Hundred Nineteenth Congress of the United States"}
          </div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[hsl(220,35%,12%)]/55">
            An Act
          </div>
          <h1 className="serif text-2xl sm:text-3xl font-black text-[hsl(220,55%,18%)] leading-tight px-4">
            {bill.title}
          </h1>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[hsl(220,35%,12%)]/55">
            Bill introduced Week {bill.week_proposed} by {bill.sponsor} ({bill.sponsor_party}) — {String(bill.topic || "").replace(/_/g, " ")}
          </div>
          <div className="h-[2px] w-32 mx-auto bg-[hsl(42,75%,48%)]" />
          <div className="inline-block text-[10px] font-bold uppercase tracking-[0.25em] bg-[hsl(220,55%,18%)] text-[hsl(38,32%,96%)] px-3 py-1 rounded">
            {statusLabel}
          </div>
        </div>

        <section className="serif text-[15px] leading-7 text-[hsl(220,35%,12%)] space-y-3">
          <p className="italic text-[hsl(220,35%,12%)]/70 text-[13px]">
            Be it enacted by the {campaign?.country === "GB" ? "Queen's most Excellent Majesty, by and with the advice and consent of Parliament" : "Senate and House of Representatives of the United States of America in Congress assembled"}:
          </p>

          <div>
            <div className="font-bold mb-1">SECTION 1. SHORT TITLE.</div>
            <p>This Act may be cited as the "{bill.title}".</p>
          </div>

          <div>
            <div className="font-bold mb-1">SECTION 2. FINDINGS AND PURPOSE.</div>
            <p>{bill.summary}</p>
          </div>

          {fxEntries.length > 0 && (
            <div>
              <div className="font-bold mb-1">SECTION 3. PROJECTED IMPACT.</div>
              <ul className="list-disc pl-6 space-y-1">
                {fxEntries.map(([k, v]: any) => (
                  <li key={k}>
                    <span className="uppercase tracking-wider text-[12px]">{k.replace(/_/g, " ")}</span>:{" "}
                    <span className={`font-bold ${Number(v) >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                      {Number(v) >= 0 ? "+" : ""}{v}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="font-bold mb-1">SECTION 4. RECORDED VOTE.</div>
            <div className="grid grid-cols-2 gap-4 text-[13px]">
              <div className="border border-[hsl(220,35%,12%)]/25 p-2">
                <div className="text-[10px] uppercase tracking-wider text-[hsl(220,35%,12%)]/60">{campaign?.country === "GB" ? "House of Commons" : "House of Representatives"}</div>
                <div className="font-mono mt-1">
                  Yea <span className="font-bold text-emerald-700">{bill.house_yea}</span> — Nay <span className="font-bold text-rose-700">{bill.house_nay}</span> (of {houseTotal})
                </div>
              </div>
              <div className="border border-[hsl(220,35%,12%)]/25 p-2">
                <div className="text-[10px] uppercase tracking-wider text-[hsl(220,35%,12%)]/60">{campaign?.country === "GB" ? "House of Lords" : "United States Senate"}</div>
                <div className="font-mono mt-1">
                  Yea <span className="font-bold text-emerald-700">{bill.senate_yea}</span> — Nay <span className="font-bold text-rose-700">{bill.senate_nay}</span> (of {senateTotal})
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="pt-3 border-t border-[hsl(220,35%,12%)]/20 text-[11px] text-[hsl(220,35%,12%)]/60 flex justify-between">
          <div>
            <div>{campaign?.president_name}</div>
            <div>{campaign?.country === "GB" ? "Prime Minister of the United Kingdom" : "President of the United States"}</div>
          </div>
          <div className="text-right italic">Week {bill.week_proposed} · Term {campaign?.term_number}</div>
        </div>

        {footer}
      </div>
    </div>
  );
}
