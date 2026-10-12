import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

type RecordRow = Record<string, any>;
type Archive = { weeks: RecordRow[]; bills: RecordRow[]; staff: RecordRow[]; conflicts: RecordRow[]; elections: RecordRow[]; reviews: RecordRow[]; orders: RecordRow[] };
const ENDINGS: Record<string, string> = { defeated: "electoral defeat", impeached: "removal from office following impeachment", term_limited: "completion of the constitutional term limit", assassinated: "assassination", sacked: "dismissal by the president" };

export const CareerArticleDialog = ({ campaign, onClose }: { campaign: RecordRow; onClose: () => void }) => {
  const [archive, setArchive] = useState<Archive | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setError("");
    const load = async () => {
      const read = async (table: "week_results" | "bills" | "cabinet_members" | "conflicts" | "elections" | "potus_agendas" | "dept_actions") => {
        const rows: RecordRow[] = [];
        for (let offset = 0; ; offset += 1000) {
          const { data, error } = await supabase.from(table).select("*").eq("campaign_id", campaign.id).order("id").range(offset, offset + 999);
          if (error) throw error;
          rows.push(...(data || []));
          if ((data?.length || 0) < 1000) return rows;
        }
      };
      const [weeks, bills, staff, conflicts, elections, reviews, orders] = await Promise.all([read("week_results"), read("bills"), read("cabinet_members"), read("conflicts"), read("elections"), campaign.mode === "secretary" ? read("potus_agendas") : [], campaign.mode === "secretary" ? read("dept_actions") : []]);
      if (!cancelled) setArchive({ weeks: weeks.sort((a, b) => a.week - b.week), bills, staff, conflicts, elections, reviews, orders });
    };
    load().catch(e => { if (!cancelled) setError(e.message || "Career records could not be loaded."); });
    return () => { cancelled = true; };
  }, [campaign.id, campaign.mode, attempt]);

  const secretary = campaign.mode === "secretary";
  const uk = campaign.country === "UK" || campaign.country === "GB";
  const name = secretary ? campaign.player_name : campaign.president_name;
  const role = secretary ? campaign.secretary_role : uk ? "Prime Minister of the United Kingdom" : "President of the United States";
  const completedWeeks = Math.max(0, (campaign.current_week || 1) - 1);
  const endYear = (campaign.start_year || 2026) + Math.floor(completedWeeks / 52);
  const years = [...new Set((archive?.weeks || []).map(w => Math.floor((w.week - 1) / 52)))];
  const ending = ENDINGS[campaign.game_status];
  const signed = (archive?.bills || []).filter(b => b.status === "signed");
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent onOpenAutoFocus={event => event.preventDefault()} className="career-article max-w-6xl p-5 sm:p-9 overflow-y-auto">
      <div className="text-xs border-b pb-3">Political biographies · Simulation archive</div>
      <DialogTitle className="article-title pr-6 break-words">{name}</DialogTitle>
      <div className="text-xs -mt-2">From the career encyclopedia</div>
      {!archive && !error && <div className="py-12 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Loading career records…</div>}
      {error && <div role="alert" className="py-8 space-y-3"><p>{error}</p><Button variant="outline" onClick={() => setAttempt(a => a + 1)}>Retry</Button></div>}
      {archive && <div className="grid md:grid-cols-[minmax(0,1fr)_260px] gap-7 items-start text-sm leading-7">
        <article className="min-w-0">
          <p><strong>{name}</strong> is a {campaign.party} politician who {ending ? "served" : "serves"} as {role} from {campaign.start_year} {ending ? `to ${endYear}` : "onward"}{secretary ? ` under President ${campaign.president_name}` : ""}. The recorded tenure spans {completedWeeks} weeks{campaign.home_state ? `, with a political base in ${campaign.home_state}` : ""}.{ending ? ` The career ended with ${ending}.` : ""} Final recorded public approval was {Math.round(campaign.approval ?? 50)}%.</p>
          <nav className="my-5 text-sm space-x-4 border-y py-2" aria-label="Article contents">{[["tenure", "Tenure"], ["policy", "Policy"], ["foreign", "Foreign affairs"], ["administration", "Administration"], ["legacy", "Legacy"], ["references", "References"]].map(([id, label]) => <a key={id} href={`#career-${id}`}>{label}</a>)}</nav>
          <h2 id="career-tenure">{secretary ? "Departmental tenure" : uk ? "Premiership" : "Presidency"}</h2>
          {years.length === 0 && <p>No completed weekly records are on file.</p>}
          {years.map(year => <section key={year}><h3 className="font-bold text-base mt-5 mb-2">{campaign.start_year + year}{years.length > 1 ? ` · Year ${year + 1}` : ""}</h3>{archive.weeks.filter(w => Math.floor((w.week - 1) / 52) === year).map(w => <p className="mb-4" key={w.id}><strong>Week {w.week}. </strong>{w.narrative_recap || w.summary} <a href={`#record-${w.week}`} className="text-xs">[{w.week}]</a></p>)}</section>)}
          <h2 id="career-policy">{secretary ? "Departmental record" : "Legislation and policy"}</h2>
          {secretary ? <>{archive.orders.length ? archive.orders.sort((a, b) => a.week - b.week).map(order => <p key={order.id} className="mb-3"><strong>Week {order.week}:</strong> {order.title || order.action_type || "Departmental memorandum"}. {order.details || order.description || order.outcome || "Filed in the departmental record."}</p>) : <p>No departmental memoranda are on file.</p>}<h3 className="font-bold mt-4">Presidential review</h3>{archive.reviews.filter(r => r.potus_reaction).sort((a, b) => a.week - b.week).map(r => <p key={r.id} className="mb-4"><strong>Week {r.week}. </strong>{r.potus_reaction}</p>)}</> : signed.length ? <ul className="list-disc pl-5">{signed.map(b => <li key={b.id} className="mb-3"><strong>{b.title}</strong> (week {b.week_resolved ?? b.week_proposed}). {b.summary}</li>)}</ul> : <p>No signed legislation is recorded.</p>}
          <h2 id="career-foreign">Foreign affairs and conflicts</h2>
          {archive.conflicts.length ? archive.conflicts.map(c => <p key={c.id} className="mb-4"><strong>{c.enemy}</strong> — {String(c.status || "").replace(/_/g, " ")}. {c.summary || c.objective}</p>) : <p>No armed conflicts are recorded in this career.</p>}
          <h2 id="career-administration">Administration</h2>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b"><th className="py-2">Office</th><th>Officeholder</th></tr></thead><tbody>{archive.staff.map(member => <tr key={member.id} className="border-b"><td className="py-2 pr-3">{member.role}</td><td>{member.name}</td></tr>)}</tbody></table></div>
          <h2 id="career-legacy">Electoral record and legacy</h2>
          {archive.elections.map(e => <p key={e.id} className="mb-3"><strong>{e.kind || "Election"}</strong>{typeof e.popular_vote_pct === "number" ? `: ${e.popular_vote_pct}% of the popular vote` : ""}{typeof e.electoral_votes === "number" ? `, ${e.electoral_votes} electoral votes` : ""}. {e.summary}</p>)}
          <p>The administration concluded with public approval of {Math.round(campaign.approval ?? 50)}%, an economy index of {campaign.economy_score ?? "unrecorded"}, and party stability of {campaign.party_stability ?? "unrecorded"}.{secretary ? ` Presidential confidence was ${Math.round(campaign.presidential_approval ?? 60)}%.` : ""}{ending ? ` Its departure followed ${ending}.` : ""}</p>
          <h2 id="career-references">References</h2>
          <ol className="list-decimal pl-5 text-xs">{archive.weeks.map(w => <li id={`record-${w.week}`} key={w.id}>Weekly administration record, week {w.week}, {campaign.start_year + Math.floor((w.week - 1) / 52)}.</li>)}</ol>
          <p className="text-xs mt-6 border-t pt-3">Categories: {campaign.party} politicians · {role} · {campaign.start_year} administrations</p>
        </article>
        <aside className="article-infobox p-3 md:sticky md:top-0 order-first md:order-last text-xs leading-6">
          <h3 className="text-xl font-bold text-center mb-3">{name}</h3><div className="text-center font-bold border-y py-2 mb-3">{role}</div>
          <dl className="grid grid-cols-[90px_1fr] gap-x-3 gap-y-2"><dt className="font-bold">In office</dt><dd>{campaign.start_year}–{ending ? endYear : "present"}<br />{completedWeeks} weeks</dd><dt className="font-bold">Party</dt><dd>{campaign.party}</dd><dt className="font-bold">Home region</dt><dd>{campaign.home_state}</dd>{secretary && <><dt className="font-bold">President</dt><dd>{campaign.president_name}</dd></>}<dt className="font-bold">Approval</dt><dd>{Math.round(campaign.approval ?? 50)}%</dd><dt className="font-bold">Departure</dt><dd>{ending || "In office"}</dd></dl>
        </aside>
      </div>}
    </DialogContent>
  </Dialog>;
};