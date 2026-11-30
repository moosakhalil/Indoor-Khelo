import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MoneyHero, Notice, ShareHint } from "@/components/BookingBits";
import { BookingMenu, FlashToast, PaymentRecordRow, PeopleTable, RecordSheet, RecordTrigger, RemindControl, type FormProps, type RecordRowData } from "@/components/BookingActions";
import { DkList, Empty, Fold, Kv } from "@/components/Dk";
import Frame from "@/components/Frame";
import { QueuedPayments, type PayHint } from "@/components/Forms7";
import PanelTabs from "@/components/PanelTabs";
import PbIcon from "@/components/PbIcons";
import Shirt from "@/components/Shirt";
import TeamBadge from "@/components/TeamBadge";
import { getBooking, linkedMatches, listHistory, listPayments, listSharing, moneyView } from "@/lib/bookings";
import { describeHistory } from "@/lib/bookingText";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { formatWhen } from "@/lib/matchRules";
import { mayManage } from "@/lib/ownerRule";
import { METHODS, money, netFor, STATUS_WORDS, surplus } from "@/lib/payments";
import { amountText, payerKey, personLine, refundHolders, remindPlan, reminderWait, splitTeams } from "@/lib/pbBooking";
import { requireAcceptedUser } from "@/lib/session";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "Booking" };
export const dynamic = "force-dynamic";

type Q = { created?: string; saved?: string; status?: string; shared?: string; linked?: string; removed?: string; reminded?: string; record?: string; e?: string; n?: string };
// Refusals (red) and plain notices (not red). Same wording as before.
const REFUSALS: Record<string, string> = {
  bad_state: "That cannot be done in this booking's current state.", forbidden: "Only members of this community can do that.", not_found: "That could not be found.",
  not_owner: "Only the person who added this, or an Admin, can do that.",
};
const NOTICES: Record<string, string> = { nobody: "Everyone's suggested share is covered, so there is nobody to remind." };

// Everything about one booking: the money on top, one Record button, then the tabs People, Records, Matches and Details. Visible to members only.
export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string; bookingId: string }>; searchParams: Promise<Q> }) {
  const { id, bookingId } = await params;
  const q = await searchParams;
  const user = await requireAcceptedUser();
  const { membership } = await requireMember(id, user.id);
  const me2 = { id: user.id, admin: membership.role === "admin" };   // delete the booking / change a payment: who added it, or an Admin (lib/ownerRule.ts)
  const b = await getBooking(id, bookingId);
  if (!b) notFound();
  // A booking that was just created goes straight to its second step, choosing who shares the cost.
  if (q.created) redirect(`/c/${id}/payments/${bookingId}/share?created=1`);
  const [sharing, payments, history, matches, members, tz] = await Promise.all([listSharing(bookingId), listPayments(bookingId), listHistory(bookingId), linkedMatches(bookingId), listApprovedMembers(id), getZone()]);
  const view = moneyView(b, sharing, payments);
  const sur = surplus(b.total_cost, sharing.length);
  const memberName = new Map(members.map((m) => [m.user_id, m.name]));
  const numberOf = new Map<string, number | null>([...members.map((m) => [m.user_id, m.player_number] as const), ...sharing.filter((s) => s.user_id).map((s) => [s.user_id!, s.player_number] as const)]);
  // who can be picked in the payment form: everyone in the sharing list, then the other members
  const people = [
    ...sharing.map((s) => ({ value: s.user_id ? `u:${s.user_id}` : `g:${s.name}`, label: `${s.name}${s.guest ? " (guest)" : ""}`, number: s.guest ? null : s.player_number })),
    ...members.filter((m) => !sharing.some((s) => s.user_id === m.user_id)).map((m) => ({ value: `u:${m.user_id}`, label: m.name, number: m.player_number })),
  ];
  // what the form may suggest for each person: what is still to the suggested share, and what they have paid in (the most a refund can be)
  const suggest: Record<string, PayHint> = {};
  for (const p of people) {
    const k = payerKey(p.value);
    suggest[p.value] = { still: view.people.find((v) => v.key === k)?.stillSuggested ?? 0, paidIn: Math.max(0, netFor(view.list, k)) };
  }
  const done = b.status === "cancelled";
  const method = (m: string) => METHODS.find((x) => x.value === m)?.label ?? m;
  const base = `/c/${id}/payments/${bookingId}`;
  const when = formatWhen(b.starts_at, tz);
  const form: FormProps = { communityId: id, bookingId, people, share: view.share, suggest, remaining: view.summary.balance };
  const me = view.people.find((p) => p.user_id === user.id) ?? null;
  const plan = remindPlan(view.people, user.id, view.share);
  const wait = reminderWait(b.last_reminder_at, Date.now());
  const remind = {
    communityId: id, bookingId, venue: b.venue_name, share: view.share, balance: view.summary.balance, due: plan.due.map((p) => ({ name: p.name, net: p.net })), guests: plan.guests, selfDue: plan.selfDue, waitMinutes: wait, noPeople: sharing.length === 0,
  };
  const holders = done ? refundHolders(payments, (uid) => memberName.get(uid)) : [];
  const heldTotal = holders.reduce((a, h) => a + h.held, 0);
  const refusal = q.e ? REFUSALS[q.e] ?? null : null;
  const info = q.e === "too_soon" ? `A reminder was sent recently. You can send another in about ${q.n ?? wait ?? 60} minutes.` : q.e ? NOTICES[q.e] ?? null : null;
  const flash = q.saved ? "Saved." : q.status ? "Status changed." : q.shared ? "Saved. The people added were told their suggested share." : q.linked ? "Linked matches saved." : q.removed ? "Record removed."
    : q.reminded ? `Reminder sent to ${q.reminded} ${q.reminded === "1" ? "person" : "people"}.` : null;

  const rows: RecordRowData[] = payments.map((p) => ({
    id: p.id, payerName: p.payer_user_id ? memberName.get(p.payer_user_id) ?? p.payer_name : p.payer_name, payerHref: p.payer_user_id ? `/c/${id}/players/${p.payer_user_id}` : null,
    number: p.payer_user_id ? numberOf.get(p.payer_user_id) ?? null : null, guest: !p.payer_user_id, kind: p.kind, amount: p.amount, methodLabel: method(p.method), paidOn: p.paid_on, reference: p.reference,
    recordedBy: p.created_by_name ?? "—", changedBy: p.changed_by_name, checkedBy: p.verified_at ? p.verified_by_name ?? "a member" : null,
    canChange: mayManage(me2, p.created_by),
  }));
  const addedBy = b.created_by_name ?? "—", changedBy = b.changed_by_name ?? "—";

  const peoplePane = view.people.length === 0 ? (
    <Empty title="Nobody chosen yet.">
      <p>Choose who shares the cost to see a suggested share and who has paid.</p>
      <Link href={`${base}/share`} className="btn gold small">Choose people</Link>
    </Empty>
  ) : (
    <>
      <PeopleTable communityId={id} meId={user.id} closed={done}
        people={view.people.map((p) => ({ id: p.id, userId: p.user_id, name: p.name, number: p.player_number, guest: p.guest, net: p.net, status: p.status, stillSuggested: p.stillSuggested }))} />
      <Fold title="Suggested share and amounts">
        {!done && <ShareHint share={view.share} people={sharing.length} surplusAmount={sur} />}
        <Kv label="Amounts for each person" rows={view.people.map((p) => [`${p.name}${p.guest ? " (guest)" : ""}`, <>{personLine(p)}<small className="muted" style={{ display: "block", fontWeight: 400 }}>{STATUS_WORDS[p.status]}</small></>])} />
        {view.summary.contributed > 0 && <small className="muted">Someone who has paid more than their share is simply shown as paid. “To check” means the money was recorded and nobody has marked it checked yet.</small>}
        <Link href={`${base}/share`} className="btn small">Choose people</Link>
      </Fold>
    </>
  );

  const recordsPane = (
    <>
      {payments.length === 0 ? (
        <Empty title="Nothing recorded yet."><p>Recording works with no signal too: it is saved on the phone and sent later.</p></Empty>
      ) : (
        <>
          <DkList label="Payment records">{rows.map((r) => <PaymentRecordRow key={r.id} communityId={id} bookingId={bookingId} base={base} r={r} />)}</DkList>
          <small className="muted">{payments.length} {payments.length === 1 ? "record" : "records"}</small>
        </>
      )}
      {done && <RecordTrigger className="btn" detail={{}}>Record payment or refund</RecordTrigger>}
    </>
  );

  const matchesPane = matches.length === 0 ? (
    <Empty title="No matches linked">
      <p>Linking never changes a score or a statistic.</p>
      <Link href={`${base}/link`} className="btn small">Link matches</Link>
    </Empty>
  ) : (
    <>
      <DkList label="Linked matches">
        {matches.map((m) => {
          const t = splitTeams(m.name);
          return (
            <Link key={m.id} href={`/c/${id}/matches/${m.id}`} className="dk-row dk-link">
              {t ? <span className="pb-pair"><TeamBadge name={t[0]} size="sm" /><TeamBadge name={t[1]} size="sm" /></span> : null}
              <span className="dk-grow"><b>{m.name}</b></span>
              <PbIcon name="chevron" size={18} />
            </Link>
          );
        })}
      </DkList>
      <small className="muted">{matches.length} linked</small>
      <Link href={`${base}/link`} className="btn small">Link matches</Link>
    </>
  );

  const detailsPane = (
    <>
      <Kv label="Booking details" rows={[
        ["Address", b.venue_address || "No address"],
        ["Contact", b.venue_contact || "–"],
        ["Duration", `${b.duration_minutes} min`],
        ["Reference", b.reference || "–"],
        ["Notes", b.notes ? <span className="pb-notes">{b.notes}</span> : "–"],
        ["Added / changed by", addedBy === changedBy ? addedBy : `Added by ${addedBy} · Changed by ${changedBy}`],
        ["Last changed", formatWhen(b.updated_at, tz)],
      ]} />
      <details className="pay-hist" id="history">
        <summary className="btn small">History</summary>
        <ol className="dk-list" aria-label="History">
          {history.map((h) => <li key={h.id} className="dk-row"><span className="dk-grow"><b>{describeHistory(h)}</b><small><time>{formatWhen(h.created_at, tz)}</time></small></span></li>)}
        </ol>
      </details>
      <small className="muted">Bookings and payments are kept apart from match results. They never change a score or a statistic.</small>
    </>
  );

  return (
    <Frame
      communityId={id} title={b.venue_name} back={`/c/${id}/payments`}
      subtitle={<small className="muted pb-sub1">{when}</small>}
      panel={<div className="stack"><RecordSheet mode="panel" form={form} />
        {!done && <section className="card pb-panel-card"><h2>Reminders</h2><p className="muted small">An in-app alert to the people whose suggested share is not covered yet. It does not make anyone pay. At most once an hour.</p><div className="pay-btns"><RemindControl {...remind} /></div></section>}
      </div>}>
      <div className="stack pb-page">
        {q.saved && <Notice tone="green">Saved.</Notice>}
        {q.status && <Notice tone="green">Status changed.</Notice>}
        {q.shared && <Notice tone="green">Saved. The people added were told their suggested share.</Notice>}
        {q.linked && <Notice tone="green">Linked matches saved.</Notice>}
        {q.removed && <Notice tone="green">Record removed.</Notice>}
        {q.reminded && <Notice tone="green">Reminder sent to {q.reminded} {q.reminded === "1" ? "person" : "people"}. Another can go out in {wait || 60} minutes.</Notice>}
        {info && <Notice tone={q.e === "too_soon" ? "gold" : "mute"}>{info}</Notice>}
        {refusal && <Notice tone="red" role="alert">{refusal}</Notice>}
        {flash && <FlashToast message={flash} />}

        <QueuedPayments bookingId={bookingId} people={people} />

        <MoneyHero s={view.summary} status={b.status} share={view.share} people={sharing.length}
          menu={<BookingMenu communityId={id} bookingId={bookingId} venue={b.venue_name} when={when} base={base} payments={payments.length} canDelete={mayManage(me2, b.created_by)} addedBy={b.created_by_name} />} />

        {done && (
          <section className="card pay-cancelled" id="refunds" role="status">
            <b>Cancelled booking</b>
            <small className="muted">This booking is cancelled. Its payment records are kept, and refunds can still be recorded by hand.</small>
            {holders.length === 0 ? (
              <small className="muted">Nothing to give back. Everyone who paid has been refunded.</small>
            ) : (
              <>
                <small className="muted">Refunds to give back, per person. {holders.length} {holders.length === 1 ? "person still holds" : "people still hold"} {money(heldTotal)}. Hand it back yourself, then write it down here.</small>
                {holders.map((h) => (
                  <div key={h.value} className="row">
                    <Shirt number={h.userId ? numberOf.get(h.userId) ?? null : null} size="small" label={h.userId ? undefined : "Guest, no player number"} />
                    <span className="grow"><b>{h.name}{!h.userId ? " (guest)" : ""}</b><small className="muted" style={{ display: "block" }}>Paid in {amountText(h.held)}</small></span>
                    <RecordTrigger className="btn gold small" detail={{ kind: "refund", payer: h.value, amount: h.held }} label={`Record refund to ${h.name}`}>Record refund</RecordTrigger>
                  </div>
                ))}
              </>
            )}
          </section>
        )}

        {me && !done && (
          <section className="card pay-yours" aria-label="Your share">
            <b>Your share: {STATUS_WORDS[me.status].toLowerCase()}</b>
            <small className="muted">{money(view.share)} suggested · paid {amountText(Math.max(0, me.net))}{me.net > view.share ? ` · ${money(me.net - view.share)} over` : ""}</small>
            <RecordTrigger className="btn gold" detail={{ payer: `u:${user.id}`, amount: me.stillSuggested }}>Record my payment</RecordTrigger>
          </section>
        )}

        {!done && (
          <div className="pay-btns">
            <RecordTrigger className="btn gold" detail={{}}>Record payment</RecordTrigger>
            <RemindControl {...remind} />
          </div>
        )}

        <div className="pay-tabs">
          <PanelTabs label="Booking sections" tabs={[
            { key: "people", label: "People", content: peoplePane },
            { key: "payments", label: "Records", content: recordsPane },
            { key: "matches", label: "Matches", content: matchesPane },
            { key: "details", label: "Details", content: detailsPane },
          ]} />
        </div>
      </div>
      <RecordSheet mode="sheet" form={form} autoOpen={q.record === "me" && !done ? { payer: `u:${user.id}`, amount: me?.stillSuggested } : null} />
    </Frame>
  );
}
