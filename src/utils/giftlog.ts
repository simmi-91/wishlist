import type { Gift, GiftStatus, Occasion } from "../types/giftlog.ts";

// Case-insensitive lookup, so "mamma" finds "Mamma"
export function findByName<T extends { name: string }>(items: T[], name: string) {
    const wanted = name.trim().toLocaleLowerCase("nb");
    return items.find((item) => item.name.trim().toLocaleLowerCase("nb") === wanted);
}

// Local date as YYYY-MM-DD
export function todayIso() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
}

export const CHRISTMAS = "Jul";
const CHRISTMAS_MODE_KEY = "giftlog.christmasMode";

// Remembered per browser, so a reload on Christmas Eve keeps the mode
export function readChristmasMode() {
    try {
        return localStorage.getItem(CHRISTMAS_MODE_KEY) === "1";
    } catch {
        return false;
    }
}

export function saveChristmasMode(on: boolean) {
    try {
        localStorage.setItem(CHRISTMAS_MODE_KEY, on ? "1" : "0");
    } catch {
        // Not stored; the mode still works until the page is reloaded
    }
}

// 23.–31. December of this year from the 23rd, otherwise of last year
export function latestChristmasWeek(now = new Date()) {
    const year = now.getMonth() === 11 && now.getDate() >= 23 ? now.getFullYear() : now.getFullYear() - 1;
    return { year, start: new Date(year, 11, 23), end: new Date(year + 1, 0, 1) };
}

// created_at is UTC from the API; compared as a point in time, so local midnight is respected
export function registeredBetween(gift: Gift, start: Date, end = new Date(8.64e15)) {
    if (gift.created_at === null) {
        return false;
    }
    const created = new Date(gift.created_at);
    return created >= start && created < end;
}

export type RegisteredWithin = "today" | "week" | "month";
const REGISTERED_DAYS: Record<RegisteredWithin, number> = { today: 1, week: 7, month: 30 };

// Local midnight, counting today as the first day
export function registeredSince(within: RegisteredWithin) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (REGISTERED_DAYS[within] - 1));
}

// Uses the API's { error } text when there is one
export function apiErrorMessage(err: unknown) {
    const body = (err as { body?: { error?: unknown } })?.body;
    if (typeof body?.error === "string") {
        return body.error;
    }
    return (err as Error)?.message ?? "Unknown error";
}

// From idea to given
export const STATUS_ORDER: GiftStatus[] = ["idea", "bought", "sent", "given"];

export const STATUS_LABELS: Record<GiftStatus, string> = {
    idea: "Idé",
    bought: "Kjøpt",
    sent: "Sendt",
    given: "Gitt",
};

// Bootstrap icon class for an occasion, matched on its name
export function occasionIcon(name: string) {
    const lower = name.toLocaleLowerCase("nb");
    if (lower.includes("jul")) {
        return "bi-snow2";
    }
    if (lower.includes("bursdag") || lower.includes("fødselsdag")) {
        return "bi-cake2";
    }
    return "bi-gift";
}

// Whole kroner with Norwegian thousands separator, e.g. "1 200 kr"
export const formatKr = (amount: number) => `${amount.toLocaleString("nb-NO")} kr`;

export const joinNames = (persons: { name: string }[]) => persons.map((person) => person.name).join(", ");
const compareNb = (a: string, b: string) => a.localeCompare(b, "nb");

// The order the gift lists show. newestFirst (history): newest year and date first, ideas without a year last.
// Then status, occasion, recipient and giver
export function sortGifts(gifts: Gift[], occasions: Occasion[], newestFirst = false) {
    const occasionName = (id: number | null) =>
        occasions.find((occasion) => occasion.id === id)?.name ?? "Uten anledning";
    return [...gifts].sort(
        (a, b) =>
            (newestFirst
                ? (b.year ?? 0) - (a.year ?? 0) || (b.date_given ?? "").localeCompare(a.date_given ?? "")
                : 0) ||
            STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
            compareNb(occasionName(a.occasion_id), occasionName(b.occasion_id)) ||
            compareNb(joinNames(a.recipients), joinNames(b.recipients)) ||
            compareNb(joinNames(a.givers), joinNames(b.givers))
    );
}

// Plain text for sharing: who to and from, then title and description when there are any.
// An empty line between the gifts
export function giftsAsText(gifts: Gift[]) {
    return gifts
        .map((gift) =>
            [`Til: ${joinNames(gift.recipients)}`, `Fra: ${joinNames(gift.givers)}`, gift.title, gift.description]
                .filter(Boolean)
                .join("\n")
        )
        .join("\n\n");
}
