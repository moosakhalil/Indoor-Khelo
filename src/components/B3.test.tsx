// @vitest-environment jsdom
// Builder 3 (UI redesign): Members, Manage member, Join requests and Community settings.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
const push = vi.fn();
const refresh = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh, replace }), usePathname: () => "/c/c1/members" }));

const setRoleB3 = vi.fn();
const removeMemberB3 = vi.fn();
const resetNumberB3 = vi.fn();
const decideRequestB3 = vi.fn();
const approveManyB3 = vi.fn();
const reopenRequestB3 = vi.fn();
vi.mock("@/app/actionsB3", () => ({
  setRoleB3: (...a: unknown[]) => setRoleB3(...a),
  removeMemberB3: (...a: unknown[]) => removeMemberB3(...a),
  resetNumberB3: (...a: unknown[]) => resetNumberB3(...a),
  decideRequestB3: (...a: unknown[]) => decideRequestB3(...a),
  approveManyB3: (...a: unknown[]) => approveManyB3(...a),
  reopenRequestB3: (...a: unknown[]) => reopenRequestB3(...a),
}));
const updateCommunityAction = vi.fn();
vi.mock("@/app/actions2", () => ({ updateCommunityAction: (...a: unknown[]) => updateCommunityAction(...a) }));

import ManageMember from "@/components/ManageMember";
import MembersList from "@/components/MembersList";
import RequestsList from "@/components/RequestsList";
import { DangerZone, SettingsForm, SettingsPreview, SettingsProvider } from "@/components/SettingsB3";
import { SnackbarProvider } from "@/components/Snackbar";
import type { MemberItem } from "@/lib/b3";

beforeEach(() => {
  [push, refresh, replace, setRoleB3, removeMemberB3, resetNumberB3, decideRequestB3, approveManyB3, reopenRequestB3, updateCommunityAction].forEach((f) => f.mockReset());
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const wrap = (ui: React.ReactNode) => render(<SnackbarProvider>{ui}</SnackbarProvider>);
const CID = "11111111-1111-4111-8111-111111111111";
const U1 = "22222222-2222-4222-8222-222222222222";

/* ---------------- Members ---------------- */
const members: MemberItem[] = [
  { user_id: "me", name: "Ali Raza", role: "admin", player_number: 7, playing_role: "batter" },
  { user_id: "u2", name: "Hamza Khan", role: "admin", player_number: 10, playing_role: "all_rounder" },
  { user_id: "u3", name: "Bilal Ahmed", role: "member", player_number: 18, playing_role: "bowler" },
  { user_id: "u4", name: "Hassan Raza", role: "member", player_number: 77, playing_role: "bowler" },
  { user_id: "u5", name: "Imran Javed", role: "member", player_number: 5, playing_role: "wicket_keeper" },
  { user_id: "u6", name: "Arsalan Mir", role: "member", player_number: null, playing_role: null },
];

describe("Members list", () => {
  it("every row is a gold shirt with the number, a name that links to the player page, an Admin tag and the playing role; a missing number is a grey shirt and says so", () => {
    const { container } = render(<MembersList members={members} meId="me" isAdmin communityId="c1" />);
    expect(container.querySelectorAll("tbody svg.shirt")).toHaveLength(6);
    expect(container.innerHTML).toContain("#8A97B5"); // grey shirt for Arsalan
    expect(screen.getByText("Choosing a new number")).toBeTruthy();
    expect(screen.getAllByText("Admin")).toHaveLength(2);
    const mine = screen.getByLabelText("Open Ali Raza (you)");
    expect(mine.getAttribute("href")).toBe("/c/c1/players/me");
    expect(mine.textContent).toBe("Ali Raza"); // tables show full names
    expect(mine.closest("tr")!.className).toBe("me"); // my row is highlighted; the link's name says "(you)"
    expect(screen.getByLabelText("Open Bilal Ahmed").closest("tr")!.textContent).toContain("Bowler");
    expect(container.querySelector(".mb-avatar, .avatar")).toBeNull(); // the shirt rule: no initials avatar
  });

  it("the table has Name, Role, M, R, W with each person's own figures, zeros for someone who has not played", () => {
    const { container } = render(<MembersList members={members} meId="me" isAdmin communityId="c1" figures={{ u3: { matches: 5, runs: 51, wickets: 2 } }} />);
    expect(Array.from(container.querySelectorAll("thead th")).map((th) => th.textContent)).toEqual(["Shirt", "Name", "Role", "M", "R", "W"]);
    const cells = (name: string) => Array.from(screen.getByLabelText(name).closest("tr")!.querySelectorAll("td")).slice(2).map((td) => td.textContent);
    expect(cells("Open Bilal Ahmed")).toEqual(["Bowler", "5", "51", "2"]);
    expect(cells("Open Arsalan Mir")).toEqual(["–", "0", "0", "0"]);
  });

  it("Invite is there for everyone; Requests, with the number waiting, only for an Admin", () => {
    const a = render(<MembersList members={members} meId="me" isAdmin communityId="c1" pending={1} />);
    expect(screen.getByRole("link", { name: "Invite" }).getAttribute("href")).toBe("/c/c1/invite");
    expect(screen.getByRole("link", { name: "Requests 1" }).getAttribute("href")).toBe("/c/c1/requests");
    a.unmount();
    render(<MembersList members={members} meId="u3" isAdmin={false} communityId="c1" />);
    expect(screen.getByRole("link", { name: "Invite" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Requests/ })).toBeNull();
  });

  it("shows the count under the chips, with places left", () => {
    render(<MembersList members={members} meId="me" isAdmin communityId="c1" />);
    expect(screen.getByRole("status").textContent).toBe("6 of 99 members, 93 places left");
  });

  it("role filters: Admins, Batters, Bowlers, All-rounders, Keepers, each with a count; the active one is solid (aria-pressed)", () => {
    render(<MembersList members={members} meId="me" isAdmin communityId="c1" />);
    const group = screen.getByRole("group", { name: "Filter by role" });
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["All 6", "Admins 2", "Batters 1", "Bowlers 2", "All-rounders 1", "Keepers 1"]);
    fireEvent.click(screen.getByRole("button", { name: /^Admins \d/ }));
    expect(screen.getByRole("button", { name: /^Admins \d/ }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: /^Admins \d/ }).className).toContain("on");
    expect(screen.getByRole("status").textContent).toBe("Showing 2 · 6 of 99 members, 93 places left");
    expect(screen.queryByLabelText("Open Bilal Ahmed")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Keepers/ }));
    expect(screen.getByLabelText("Open Imran Javed")).toBeTruthy();
  });

  it("name search is a substring; a number only matches exactly; an x clears the search", () => {
    render(<MembersList members={members} meId="me" isAdmin communityId="c1" />);
    const box = screen.getByLabelText(/Search members/);
    fireEvent.change(box, { target: { value: "ha" } });
    expect(screen.getByLabelText("Open Hamza Khan")).toBeTruthy();
    expect(screen.getByLabelText("Open Hassan Raza")).toBeTruthy();
    expect(screen.queryByLabelText("Open Imran Javed")).toBeNull();
    fireEvent.change(box, { target: { value: "7" } });
    expect(screen.getByLabelText("Open Ali Raza (you)")).toBeTruthy();
    expect(screen.queryByLabelText("Open Hassan Raza")).toBeNull(); // 77 is not 7
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect((box as HTMLInputElement).value).toBe("");
    expect(screen.getByLabelText("Open Hassan Raza")).toBeTruthy();
  });

  it("no result: a real empty state that names the rule, and a Clear search button that brings everyone back", () => {
    render(<MembersList members={members} meId="me" isAdmin communityId="c1" />);
    fireEvent.change(screen.getByLabelText(/Search members/), { target: { value: "zzz" } });
    expect(screen.getByText("No one matches")).toBeTruthy();
    expect(screen.getByText(/name or an exact player number/)).toBeTruthy();
    const buttons = screen.getAllByRole("button", { name: "Clear search" });
    fireEvent.click(buttons[buttons.length - 1]!);
    expect(screen.queryByText("No one matches")).toBeNull();
    expect(screen.getByLabelText("Open Bilal Ahmed")).toBeTruthy();
  });

  it("an Admin taps the shirt: a pop-up over the list offers profile, Make Admin, reset and Remove", () => {
    wrap(<MembersList members={members} meId="me" isAdmin communityId="c1" communityName="KICC" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Actions for Bilal Ahmed" }));
    const pop = screen.getByRole("dialog", { name: "Bilal Ahmed" });
    expect(within(pop).getByRole("link", { name: "View player profile" }).getAttribute("href")).toBe("/c/c1/players/u3");
    expect(within(pop).getByRole("button", { name: "Make Admin" })).toBeTruthy();
    expect(within(pop).getByRole("button", { name: "Reset number 18" })).toBeTruthy();
    expect(within(pop).getByRole("button", { name: "Remove from community" })).toBeTruthy();
    fireEvent.click(within(pop).getAllByRole("button", { name: "Close" })[0]!);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(replace).not.toHaveBeenCalled(); // opened from the list: closing stays on the list
  });

  it("an Admin can also tap the rest of a row; their own row opens the Leaving rows", () => {
    wrap(<MembersList members={members} meId="me" isAdmin communityId="c1" />);
    fireEvent.click(screen.getByLabelText("Open Ali Raza (you)").closest("tr")!.querySelectorAll("td")[2]!);
    expect(within(screen.getByRole("dialog")).getByText("Leaving")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("the pop-up of an Admin offers Take Admin away and switches Remove off with the reason; no number means nothing to reset", () => {
    wrap(<MembersList members={members} meId="me" isAdmin communityId="c1" />);
    fireEvent.click(screen.getByRole("button", { name: "Actions for Hamza Khan" }));
    expect(screen.getByRole("button", { name: "Take Admin away" })).toBeTruthy();
    expect((screen.getByRole("button", { name: "Remove from community" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Hamza is an Admin. Take Admin away first.")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Close" })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Actions for Arsalan Mir" }));
    expect((screen.getByRole("button", { name: "Reset number" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/Nothing to reset/)).toBeTruthy();
  });

  it("arriving on a member's own address opens the pop-up with its question; closing goes back to the list address", () => {
    wrap(<MembersList members={members} meId="me" isAdmin communityId="c1" open={{ userId: "u3", wants: "remove" }} />);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Keep" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Close" })[0]!);
    expect(replace).toHaveBeenCalledWith("/c/c1/members", { scroll: false });
    expect(removeMemberB3).not.toHaveBeenCalled();
  });

  it("a member (not Admin) gets no Admin buttons; a tap on a row opens the player page; same filters", () => {
    const { container } = render(<MembersList members={members} meId="u3" isAdmin={false} communityId="c1" />);
    expect(screen.queryByRole("button", { name: /^Actions for/ })).toBeNull();
    fireEvent.click(screen.getByLabelText("Open Imran Javed").closest("tr")!.querySelectorAll("td")[2]!);
    expect(push).toHaveBeenCalledWith("/c/c1/players/u5");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: /^Bowlers/ })).toBeTruthy();
    expect(container.textContent).not.toContain("manage someone");
  });

  it("sort by number puts the people without a number last; the fold says what the order is", () => {
    const { container } = render(<MembersList members={members} meId="me" isAdmin communityId="c1" />);
    expect(screen.getByText("Sort: Name")).toBeTruthy();
    fireEvent.click(within(screen.getByRole("group", { name: "Sort members" })).getByRole("button", { name: "Number" }));
    expect(screen.getByText("Sort: Number")).toBeTruthy();
    const names = Array.from(container.querySelectorAll("tbody .cm6-name")).map((a) => a.textContent);
    expect(names[0]).toBe("Imran Javed"); // number 5
    expect(names[names.length - 1]).toBe("Arsalan Mir");
  });
});

/* ---------------- Manage member ---------------- */
const baseProps = { communityId: CID, communityName: "Karachi Indoor Cricket Club", userId: U1, name: "Bilal Ahmed", role: "member" as const, number: 18, isSelf: false, adminCount: 2 };

describe("Manage member", () => {
  it("a pop-up named after the person: gold shirt with the number, who they are, then one row per action; no hidden expander", () => {
    const { container } = wrap(<ManageMember {...baseProps} />);
    expect(screen.getByRole("dialog", { name: "Bilal Ahmed" })).toBeTruthy();
    expect(screen.getByLabelText("Player number 18")).toBeTruthy();
    expect(container.querySelector(".cm6-who p")!.textContent).toBe("Bilal Ahmed · Member · number 18");
    expect(screen.getByRole("button", { name: "Make Admin" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reset number 18" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Remove from community" })).toBeTruthy();
    expect(screen.getByText("Admins can approve people, change settings and manage members. There must always be one.")).toBeTruthy();
    expect(container.querySelector("details")).toBeNull();
    expect(screen.getByRole("link", { name: "View player profile" }).getAttribute("href")).toBe(`/c/${CID}/players/${U1}`);
  });

  it("Remove opens a dialog that names the person; the button says what it does; it removes and goes back to the list", async () => {
    removeMemberB3.mockResolvedValue("ok");
    wrap(<ManageMember {...baseProps} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove from community" }));
    const dlg = screen.getByRole("alertdialog");
    expect(within(dlg).getByText("Remove Bilal from the community?")).toBeTruthy();
    expect(dlg.textContent).toContain("Bilal Ahmed");
    expect(dlg.textContent).toContain("Karachi Indoor Cricket Club");
    expect(dlg.textContent).toContain("number 18 is freed");
    expect(within(dlg).getByRole("button", { name: "Keep" })).toBeTruthy();
    expect(removeMemberB3).not.toHaveBeenCalled();
    fireEvent.click(within(dlg).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(removeMemberB3).toHaveBeenCalledWith(CID, U1));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/c/${CID}/members`));
  });

  it("Remove is switched off for an Admin, with the reason", () => {
    wrap(<ManageMember {...baseProps} name="Hamza Khan" role="admin" />);
    const btn = screen.getByRole("button", { name: "Remove from community" });
    expect((btn as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Hamza is an Admin. Take Admin away first.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Take Admin away/ })).toBeTruthy();
  });

  it("Take Admin away is switched off for the only Admin, with the reason", () => {
    wrap(<ManageMember {...baseProps} name="Ali Raza" role="admin" isSelf adminCount={1} />);
    expect((screen.getByRole("button", { name: /Take Admin away/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/You are the only Admin/)).toBeTruthy();
  });

  it("own pop-up: Leaving rows point to the Community page and there is no Remove", () => {
    wrap(<ManageMember {...baseProps} name="Ali Raza" role="admin" isSelf adminCount={2} />);
    expect(screen.getByText("Leaving")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Go to Community/ }).getAttribute("href")).toBe(`/c/${CID}/community`);
    expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull();
    expect(screen.getByText("YOU")).toBeTruthy();
  });

  it("Reset number asks first with the consequence, then frees the number and shows the green notice", async () => {
    resetNumberB3.mockResolvedValue("ok");
    const { container } = wrap(<ManageMember {...baseProps} />);
    fireEvent.click(screen.getByRole("button", { name: "Reset number 18" }));
    const dlg = screen.getByRole("alertdialog");
    expect(within(dlg).getByText("Reset number 18?")).toBeTruthy();
    expect(dlg.textContent).toContain("Bilal must pick a new one.");
    expect(dlg.textContent).toContain("blocked");
    expect(resetNumberB3).not.toHaveBeenCalled();
    fireEvent.click(within(dlg).getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(resetNumberB3).toHaveBeenCalledWith(CID, U1));
    await waitFor(() => expect(container.querySelector(".mb-banner.green")?.textContent).toContain("must choose a new number"));
    expect(refresh).toHaveBeenCalled();
  });

  it("a member with no number: dashed grey shirt, 'Choosing a new number', and the number row says nothing to reset", () => {
    const { container } = wrap(<ManageMember {...baseProps} name="Arsalan Mir" number={null} />);
    expect(container.querySelector(".mb-shirt-none")).toBeTruthy();
    expect(container.innerHTML).toContain("#8A97B5");
    expect(container.querySelector(".cm6-who")!.textContent).toContain("Choosing a new number");
    expect(screen.getByText(/Nothing to reset/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Reset number" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Remove from community" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("Make Admin happens at once, says so, and Undo calls the opposite action", async () => {
    setRoleB3.mockResolvedValue("ok");
    wrap(<ManageMember {...baseProps} />);
    fireEvent.click(screen.getByRole("button", { name: /Make Admin/ }));
    await waitFor(() => expect(setRoleB3).toHaveBeenCalledWith(CID, U1, "admin"));
    await screen.findByText("Bilal Ahmed is now an Admin");
    expect(screen.getByText("Admin role changed")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(setRoleB3).toHaveBeenLastCalledWith(CID, U1, "member"));
    await screen.findByText("Bilal Ahmed is a member again");
  });

  it("Take Admin away also gets an Undo that makes them Admin again", async () => {
    setRoleB3.mockResolvedValue("ok");
    wrap(<ManageMember {...baseProps} name="Hamza Khan" role="admin" />);
    fireEvent.click(screen.getByRole("button", { name: /Take Admin away/ }));
    await waitFor(() => expect(setRoleB3).toHaveBeenCalledWith(CID, U1, "member"));
    fireEvent.click(await screen.findByRole("button", { name: "Undo" }));
    await waitFor(() => expect(setRoleB3).toHaveBeenLastCalledWith(CID, U1, "admin"));
  });

  it("taking your own Admin away asks first (there is no Undo for it)", async () => {
    setRoleB3.mockResolvedValue("ok");
    wrap(<ManageMember {...baseProps} name="Ali Raza" role="admin" isSelf adminCount={2} />);
    fireEvent.click(screen.getByRole("button", { name: /Take Admin away/ }));
    expect(within(screen.getByRole("alertdialog")).getByText("Give up your own Admin role?")).toBeTruthy();
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Give up" }));
    await waitFor(() => expect(setRoleB3).toHaveBeenCalledWith(CID, U1, "member"));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/c/${CID}/members`));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("every server error shows in one banner pattern: a bold headline, then the reason", () => {
    const cases: [string, string][] = [
      ["is_admin", "Cannot remove an Admin"], ["is_self", "You cannot remove yourself"], ["last_admin", "You are the only Admin"],
      ["not_found", "Member not found"], ["forbidden", "Admins only"], ["no_change", "No change"],
    ];
    for (const [code, headline] of cases) {
      const { container, unmount } = wrap(<ManageMember {...baseProps} initialError={code} />);
      const b = container.querySelector(".mb-banner")!;
      expect(b.querySelector("b")!.textContent).toBe(headline);
      expect(b.querySelector("span")!.textContent!.length).toBeGreaterThan(5);
      unmount();
    }
  });

  it("is_admin banner carries a Take Admin away button; no_change is neutral, not red; last_admin offers Choose an Admin", async () => {
    setRoleB3.mockResolvedValue("ok");
    const a = wrap(<ManageMember {...baseProps} name="Hamza Khan" role="admin" initialError="is_admin" />);
    const bannerBtn = within(a.container.querySelector(".mb-banner") as HTMLElement).getByRole("button", { name: "Take Admin away" });
    fireEvent.click(bannerBtn);
    await waitFor(() => expect(setRoleB3).toHaveBeenCalledWith(CID, U1, "member"));
    a.unmount();
    const n = wrap(<ManageMember {...baseProps} initialError="no_change" />);
    expect(n.container.querySelector(".mb-banner")!.className).toContain("mute");
    expect(n.container.querySelector(".mb-banner")!.className).not.toContain("red");
    n.unmount();
    wrap(<ManageMember {...baseProps} name="Ali Raza" role="admin" isSelf adminCount={1} initialError="last_admin" />);
    expect(screen.getByRole("link", { name: "Choose an Admin" }).getAttribute("href")).toBe(`/c/${CID}/members`);
  });

  it("a server error from an action lands in the same banner (person left in the meantime)", async () => {
    removeMemberB3.mockResolvedValue("not_found");
    wrap(<ManageMember {...baseProps} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove from community" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remove" }));
    await screen.findByText("Member not found");
    expect(push).not.toHaveBeenCalled();
  });

  it("?do=remove opens the Remove question on arrival (from the list menu) but never does anything by itself", () => {
    wrap(<ManageMember {...baseProps} autoOpen="remove" />);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(removeMemberB3).not.toHaveBeenCalled();
  });
});

/* ---------------- Join requests ---------------- */
const reqs = [
  { userId: "r1", name: "Zeeshan Anwar", asked: "2 h ago" },
  { userId: "r2", name: "Mubashir Hassan", asked: "5 h ago" },
  { userId: "r3", name: "Kashif Mehmood", asked: "yesterday" },
];

describe("Join requests", () => {
  it("each request shows when it was made; the grey shirt and the repeated 'Number chosen after approval' are gone (said once)", () => {
    const { container } = wrap(<RequestsList communityId="c1" requests={reqs} members={24} />);
    expect(screen.getByText("Asked 2 h ago")).toBeTruthy();
    expect(screen.getByText("Asked yesterday")).toBeTruthy();
    expect(container.querySelector("svg.shirt")).toBeNull();
    expect(container.textContent!.match(/Number chosen after approval/g) ?? []).toHaveLength(0);
    expect(container.textContent!.match(/choose their number/g)!.length).toBe(1);
    expect(screen.getByText("3 waiting")).toBeTruthy();
  });

  it("shows places left (cap 99): members now and places left", () => {
    const { container } = wrap(<RequestsList communityId="c1" requests={reqs} members={24} />);
    expect(container.textContent).toContain("24 of 99");
    expect(screen.getByText("Places left").nextElementSibling!.textContent).toBe("75");
  });

  it("Approve is the main button, then a message says who was approved and what happens next", async () => {
    decideRequestB3.mockResolvedValue("ok");
    wrap(<RequestsList communityId="c1" requests={reqs} members={24} />);
    fireEvent.click(screen.getByRole("button", { name: "Approve Zeeshan Anwar" }));
    await waitFor(() => expect(decideRequestB3).toHaveBeenCalledWith("c1", "r1", "approve"));
    await screen.findByText("Zeeshan Anwar approved. They choose a player number next.");
    expect(screen.queryByRole("button", { name: "Approve Zeeshan Anwar" })).toBeNull();
    expect(screen.getByText("2 waiting")).toBeTruthy();
  });

  it("Reject has no dialog: it happens at once with an Undo that puts the request back", async () => {
    decideRequestB3.mockResolvedValue("ok");
    reopenRequestB3.mockResolvedValue("ok");
    wrap(<RequestsList communityId="c1" requests={reqs} members={24} />);
    fireEvent.click(screen.getByRole("button", { name: "Reject Zeeshan Anwar" }));
    await waitFor(() => expect(decideRequestB3).toHaveBeenCalledWith("c1", "r1", "reject"));
    await screen.findByText("Zeeshan Anwar rejected");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(reopenRequestB3).toHaveBeenCalledWith("c1", "r1"));
    await screen.findByText("Zeeshan Anwar is waiting again");
    expect(screen.getByRole("button", { name: "Approve Zeeshan Anwar" })).toBeTruthy();
  });

  it("one request: Select and Approve all are there too, as drawn, and ask first", () => {
    wrap(<RequestsList communityId="c1" requests={[reqs[0]!]} members={24} />);
    expect(screen.getByRole("button", { name: "Select" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Approve all" }));
    expect(within(screen.getByRole("alertdialog")).getByText("Approve all 1 person?")).toBeTruthy();
    expect(approveManyB3).not.toHaveBeenCalled();
    expect(screen.getByText("1 waiting")).toBeTruthy();
  });

  it("Approve all asks first, then approves everybody in one call", async () => {
    approveManyB3.mockResolvedValue({ approved: ["r1", "r2", "r3"], failed: [] });
    wrap(<RequestsList communityId="c1" requests={reqs} members={24} />);
    fireEvent.click(screen.getByRole("button", { name: "Approve all" }));
    const dlg = screen.getByRole("alertdialog");
    expect(dlg.textContent).toContain("72 places will be left");
    expect(approveManyB3).not.toHaveBeenCalled();
    fireEvent.click(within(dlg).getByRole("button", { name: "Approve 3" }));
    await waitFor(() => expect(approveManyB3).toHaveBeenCalledWith("c1", ["r1", "r2", "r3"]));
    await screen.findByText(/3 people approved/);
  });

  it("select mode: tick two of three, the button counts them", async () => {
    approveManyB3.mockResolvedValue({ approved: ["r1", "r3"], failed: [] });
    wrap(<RequestsList communityId="c1" requests={reqs} members={24} />);
    fireEvent.click(screen.getByRole("button", { name: "Select" }));
    expect(screen.getByText("0 selected")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Approve 0" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText("Select Zeeshan Anwar"));
    fireEvent.click(screen.getByLabelText("Select Kashif Mehmood"));
    expect(screen.getByText("2 selected")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Approve 2" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Approve 2" }));
    await waitFor(() => expect(approveManyB3).toHaveBeenCalledWith("c1", ["r1", "r3"]));
  });

  it("when the community is full, Approve is switched off and the banner says why", () => {
    wrap(<RequestsList communityId="c1" requests={reqs} members={99} />);
    expect((screen.getByRole("button", { name: "Approve Zeeshan Anwar" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("The community is full")).toBeTruthy();
  });

  it("empty: 'No one is waiting' with an Invite friends button, and the rules card", () => {
    wrap(<RequestsList communityId="c1" requests={[]} members={24} />);
    expect(screen.getByText("No one is waiting")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Invite friends/ }).getAttribute("href")).toBe("/c/c1/invite");
    expect(screen.getByText("What happens next")).toBeTruthy();
  });

  it("a decision that someone else already made says so instead of failing", async () => {
    decideRequestB3.mockResolvedValue("not_pending");
    wrap(<RequestsList communityId="c1" requests={reqs} members={24} />);
    fireEvent.click(screen.getByRole("button", { name: "Approve Zeeshan Anwar" }));
    await screen.findByText("Zeeshan Anwar was already decided by someone else.");
  });
});

/* ---------------- Community settings ---------------- */
const init = { name: "Karachi Indoor Cricket Club", location: "Clifton, Karachi", description: "Weekly indoor cricket.", approval: true };
const settings = (extra?: React.ReactNode) => wrap(
  <SettingsProvider initial={init} memberCount={24}>
    <SettingsForm communityId="c1" />
    <SettingsPreview />
    {extra}
  </SettingsProvider>,
);

describe("Community settings", () => {
  it("holds every existing field", () => {
    settings();
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe(init.name);
    expect((screen.getByLabelText("Location") as HTMLInputElement).value).toBe(init.location);
    expect((screen.getByLabelText("Description") as HTMLTextAreaElement).value).toBe(init.description);
    expect((screen.getByRole("switch", { name: "Admin approves new members" }) as HTMLInputElement).checked).toBe(true);
  });

  it("counters show 27/60 style numbers and warn near the limit (and keep the browser limit as a safety net)", () => {
    const { container } = settings();
    expect(screen.getByLabelText("27 of 60 characters")).toBeTruthy();
    expect(container.querySelector("#s-name")!.getAttribute("maxlength")).toBe("60");
    expect(container.querySelector("#s-loc")!.getAttribute("maxlength")).toBe("80");
    expect(container.querySelector("#s-desc")!.getAttribute("maxlength")).toBe("300");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "x".repeat(60) } });
    const c = screen.getByLabelText("60 of 60 characters, limit reached");
    expect(c.className).toContain("warn");
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "y".repeat(252) } });
    expect(screen.getByLabelText("252 of 300 characters").className).toContain("warn");
  });

  it("Save is off until something changes; then Save and Discard are on; Discard brings the saved text back", () => {
    settings();
    const save = () => screen.getByRole("button", { name: /^(Save|Saving…)$/ }) as HTMLButtonElement;
    const discard = () => screen.getByRole("button", { name: "Discard changes" }) as HTMLButtonElement;
    expect(save().disabled).toBe(true);
    expect(discard().disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "New name" } });
    expect(save().disabled).toBe(false);
    expect(discard().disabled).toBe(false);
    expect(screen.getByLabelText("Name").className).toContain("st-changed");
    fireEvent.click(discard());
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe(init.name);
    expect(save().disabled).toBe(true);
  });

  it("the preview follows what is typed (name, members, place, description) and shows ? for an empty name", () => {
    settings();
    const prev = screen.getByLabelText("Preview");
    expect(prev.textContent).toContain("Karachi Indoor Cricket Club");
    expect(prev.textContent).toContain("24 of 99 members · Clifton, Karachi");
    expect(prev.textContent).toContain("KI");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "" } });
    expect(prev.textContent).toContain("?");
    expect(prev.textContent).toContain("Community name");
  });

  it("switching approval off shows Off, explains the result and shows the gold 'Open joining' warning", () => {
    const { container } = settings();
    expect(screen.getByText("New people wait in Join requests until an Admin says yes.")).toBeTruthy();
    expect(screen.queryByText(/Open joining/)).toBeNull();
    expect(container.querySelector(".cm6-switch b")!.textContent).toBe("On");
    fireEvent.click(screen.getByRole("switch", { name: "Admin approves new members" }));
    expect(container.querySelector(".cm6-switch b")!.textContent).toBe("Off");
    expect(screen.getByText("Open joining: anyone who gets the link can join.").className).toContain("gold");
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("a name that is too short shows the server text with an icon and a red ring; Save stays on so it can be fixed", async () => {
    updateCommunityAction.mockResolvedValue({ fieldErrors: { name: "Give your community a name (at least 2 letters)." }, error: "Please fix the highlighted fields." });
    const { container } = settings();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Give your community a name (at least 2 letters).");
    expect(container.querySelector("#s-name")!.className).toContain("st-bad");
    expect(container.querySelector(".st-err svg")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ok" } });
    expect(container.querySelector(".st-err")).toBeNull(); // editing clears the error
  });

  it("saving: the button reads Saving… and is off; then a green 'Saved / Everyone now sees the new details' and Save returns to off", async () => {
    let done: (v: unknown) => void = () => {};
    updateCommunityAction.mockImplementation(() => new Promise((r) => { done = r; }));
    settings();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "New name" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const busy = await screen.findByRole("button", { name: "Saving…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("New name");
    await act(async () => { done({ message: "Saved." }); });
    await screen.findByText("Everyone now sees the new details.");
    expect(screen.getByText("Saved")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
    const sent = updateCommunityAction.mock.calls[0]![1] as FormData;
    expect(sent.get("name")).toBe("New name");
    expect(sent.get("communityId")).toBe("c1");
    expect(sent.get("approvalRequired")).toBe("on");
  });

  it("the approval switch is sent as off when unticked (a missing value means off, as before)", async () => {
    updateCommunityAction.mockResolvedValue({ message: "Saved." });
    settings();
    fireEvent.click(screen.getByLabelText(/Admin approves new members/));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(updateCommunityAction).toHaveBeenCalled());
    expect((updateCommunityAction.mock.calls[0]![1] as FormData).get("approvalRequired")).toBeNull();
  });

  it("demoted while editing: a titled red banner, not a stray red line", async () => {
    updateCommunityAction.mockResolvedValue({ error: "Only an Admin can change the settings." });
    const { container } = settings();
    fireEvent.change(screen.getByLabelText("Location"), { target: { value: "Karachi" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Only an Admin can change the settings.");
    const b = container.querySelector(".mb-banner.red")!;
    expect(b.querySelector("b")!.textContent).toBe("Could not save");
  });

  it("the danger zone is its own red card and still leads to the type-the-name delete page", () => {
    settings(<DangerZone communityId="c1" />);
    const link = screen.getByRole("link", { name: /Delete community/ });
    expect(link.getAttribute("href")).toBe("/c/c1/delete");
    expect(screen.getByLabelText("Danger zone").className).toContain("st-danger");
  });
});
