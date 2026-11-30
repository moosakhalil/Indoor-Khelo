import Link from "next/link";
import CommunityLogo from "@/components/CommunityLogo";
import { Chevron, Empty } from "@/components/Dk";
import EnOpenLink from "@/components/EnOpenLink";
import Shirt from "@/components/Shirt";
import type { EnMine } from "@/components/EnCommunityList";

function CreateJoin() {
  return (
    <div className="ft6-two">
      <Link href="/create" className="btn">Create</Link>
      <Link href="/join" className="btn gold">Join</Link>
    </div>
  );
}

/** Each community is one tappable row: logo, name, role and number in words, the player's gold shirt (grey with a dash
 *  while waiting) and a chevron. "Last opened" is shown only when the ik_last cookie really points at it; the row the app
 *  opens by default has a gold chevron. */
export default function EnSwitchList({ mine, preferredId, lastId }: { mine: EnMine[]; preferredId?: string; lastId?: string }) {
  if (mine.length === 0) {
    return (
      <>
        <Empty title="You are not in a community yet"><p>Create one for your group, or join one with an invite link.</p></Empty>
        <CreateJoin />
      </>
    );
  }
  return (
    <>
      <ul className="dk-list ft6-ul">
        {mine.map((c) => {
          const pend = c.status === "pending";
          return (
            <li key={c.id} className={`en-ccard${c.id === preferredId ? " pref" : ""}`}>
              <EnOpenLink id={c.id} name={c.name} label={pend ? "Status" : "Open"} primary={c.id === preferredId} pending={pend} describedBy={`sw-${c.id}`}>
                <CommunityLogo name={c.name} />
                <span className="dk-grow">
                  <b>{c.name}</b>
                  <small id={`sw-${c.id}`}>
                    {pend ? (
                      <><span>Pending</span> · <span>Status</span> · <span>Waiting for approval</span></>
                    ) : (
                      <>
                        <span>{c.role === "admin" ? "Admin" : "Member"}</span>
                        {c.player_number !== null && <> · <span>#{c.player_number}</span></>}
                        {c.id === lastId && <> · <span>Last opened</span></>}
                      </>
                    )}
                  </small>
                </span>
                {pend ? <Shirt number={null} size="small" label="No player number yet" /> : <Shirt number={c.player_number} size="small" />}
                <Chevron />
              </EnOpenLink>
            </li>
          );
        })}
      </ul>
      <CreateJoin />
      <p className="ft6-small">Tap one to open it.</p>
    </>
  );
}
