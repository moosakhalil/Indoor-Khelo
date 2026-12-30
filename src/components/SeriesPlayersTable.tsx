// The table of everyone who played in a series. No hooks: drawn from plain data, so it can be tested without a database.
import Link from "next/link";
import Shirt from "@/components/Shirt";
import WideTable from "@/components/WideTable";
import type { SeriesPlayer } from "@/lib/seriesPlayers";

export default function SeriesPlayersTable({ communityId, players, meId }: { communityId: string; players: SeriesPlayer[]; meId?: string }) {
  return (
    <section className="sr-players">
      <WideTable keep={1} bar={<h2>Every player</h2>} foot="Points are Player of the Match points added up over this series. Guests are not listed.">
      <table className="board" aria-label="Every player in this series">
        <thead>
          <tr>
            <th scope="col">Player</th><th scope="col" aria-label="Matches">M</th><th scope="col">Runs</th><th scope="col" aria-label="Wickets">Wkts</th>
            <th scope="col" aria-label="Catches">Ct</th><th scope="col" aria-label="Points">Pts</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => (
            <tr key={p.userId} className={p.userId === meId ? "me" : undefined}>
              <th scope="row">
                <span className="sr-prow"><Shirt number={p.number} size="small" /><span className="gt-nm"><Link href={`/c/${communityId}/players/${p.userId}`}>{p.name}</Link></span></span>
              </th>
              <td>{p.matches}</td><td>{p.runs}</td><td>{p.wickets}</td><td>{p.catches}</td><td><b>{p.points}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
      </WideTable>
    </section>
  );
}
