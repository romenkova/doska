/** What the deadline chip and input show. `deadline` is the due/end day. */
export interface DeadlineValue {
  deadline: string | null
  /** `HH:MM` */
  deadlineTime: string | null
  startDate: string | null
  /** `HH:MM`, on `startDate`, or on `deadline` when there is none. */
  startTime: string | null
  /** IANA zone the times are in. */
  deadlineTz: string | null
}

export const NO_DEADLINE: DeadlineValue = {
  deadline: null,
  deadlineTime: null,
  startDate: null,
  startTime: null,
  deadlineTz: null,
}
