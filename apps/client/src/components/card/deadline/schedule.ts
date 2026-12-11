import type { Schedule } from "@doska/contract"

/** The card as the ICS needs it. */
export type ScheduledCard = Schedule & { id: string; title: string }
