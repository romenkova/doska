import {
  NO_SCHEDULE,
  SCHEDULE_FIELDS,
  type Attachment,
  type Card,
  type Schedule,
} from "@doska/contract"
import {
  clean,
  nameList,
  num,
  render,
  split,
  str,
  tagList,
  toAttachmentRefs,
  toFileRefs,
  unshownIn,
} from "./card-format"

/** Keys the vault owns */
const KNOWN = [
  "id",
  "number",
  "title",
  "deadline",
  "deadlineTime",
  "startDate",
  "startTime",
  "deadlineTz",
  "priority",
  "tags",
  "users",
  "archived",
  "attachments",
  "stamps",
  "bodyConflict",
  "syncedBody",
]

export type CardPatch = Partial<
  Pick<Card, "title" | "body" | "priority" | "tags" | "users" | "archived"> &
    Schedule
>

/**
 * A card as a Markdown file: its fields as YAML frontmatter, then the body.
 * Converts both ways, so this is the only place that knows how a card looks on
 * disk.
 */
export class CardFile {
  readonly id: string
  readonly number: number | null
  readonly title: string
  readonly body: string
  readonly deadline: string
  readonly deadlineTime: string
  readonly startDate: string
  readonly startTime: string
  readonly deadlineTz: string
  readonly priority: string
  readonly tags: string[]
  readonly users: string[]
  readonly archived: boolean
  readonly attachments: Attachment[]
  readonly extra: Record<string, unknown>

  constructor(fields: {
    id?: string
    number?: number | null
    title?: string
    body?: string
    deadline?: string
    deadlineTime?: string
    startDate?: string
    startTime?: string
    deadlineTz?: string
    priority?: string
    tags?: string[]
    users?: string[]
    archived?: boolean
    attachments?: Attachment[]
    extra?: Record<string, unknown>
  }) {
    this.id = fields.id ?? ""
    this.number = fields.number ?? null
    this.title = fields.title ?? ""
    this.body = clean(fields.body ?? "")
    this.deadline = fields.deadline ?? ""
    this.deadlineTime = fields.deadlineTime ?? ""
    this.startDate = fields.startDate ?? ""
    this.startTime = fields.startTime ?? ""
    this.deadlineTz = fields.deadlineTz ?? ""
    this.priority = fields.priority ?? ""
    this.tags = fields.tags ?? []
    this.users = fields.users ?? []
    this.archived = fields.archived ?? false
    this.attachments = fields.attachments ?? []
    this.extra = fields.extra ?? {}
  }

  static fromCard(card: Card, extra: Record<string, unknown> = {}): CardFile {
    return new CardFile({
      id: card.id,
      number: card.number,
      title: card.title,
      body: card.body,
      deadline: card.deadline ?? "",
      deadlineTime: card.deadlineTime ?? "",
      startDate: card.startDate ?? "",
      startTime: card.startTime ?? "",
      deadlineTz: card.deadlineTz ?? "",
      priority: card.priority,
      tags: card.tags ?? [],
      users: card.users ?? [],
      archived: Boolean(card.archived),
      attachments: card.attachments,
      extra,
    })
  }

  static parse(source: string): CardFile {
    const { front, body } = split(source)
    if (front === null) return new CardFile({ body: toAttachmentRefs(body) })

    const extra: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(front)) {
      if (!KNOWN.includes(key)) extra[key] = value
    }

    return new CardFile({
      id: str(front.id),
      number: num(front.number),
      title: str(front.title),
      body: toAttachmentRefs(body),
      deadline: str(front.deadline),
      deadlineTime: time(front.deadlineTime),
      startDate: str(front.startDate),
      startTime: time(front.startTime),
      deadlineTz: str(front.deadlineTz),
      priority: str(front.priority),
      tags: tagList(front.tags),
      users: nameList(front.users),
      archived: front.archived === true,
      extra,
    })
  }

  get text(): string {
    const body = toFileRefs(this.body)
    const front: Record<string, unknown> = { id: this.id }
    if (this.number !== null) front.number = this.number
    front.title = this.title
    if (this.deadline) front.deadline = this.deadline
    if (this.deadlineTime) front.deadlineTime = this.deadlineTime
    if (this.startDate) front.startDate = this.startDate
    if (this.startTime) front.startTime = this.startTime
    if (this.deadlineTz) front.deadlineTz = this.deadlineTz
    if (this.priority) front.priority = this.priority
    if (this.tags.length > 0) front.tags = this.tags
    if (this.users.length > 0) front.users = this.users
    if (this.archived) front.archived = true
    const unshown = unshownIn(body, this.attachments)
    if (unshown.length > 0) front.attachments = unshown
    Object.assign(front, this.extra)

    return render(front, body)
  }

  /** What this file changes about `card`, or null when it says the same. */
  patchFor(card: Card): CardPatch | null {
    const patch: CardPatch = {}
    if (this.title !== card.title) patch.title = this.title
    if (this.body !== clean(card.body)) patch.body = this.body
    const schedule = this.schedulePatchFor(card)
    if (schedule) Object.assign(patch, schedule)
    if (this.priority !== card.priority) patch.priority = this.priority
    if (!sameList(this.tags, card.tags ?? [])) patch.tags = this.tags
    if (!sameList(this.users, card.users ?? [])) patch.users = this.users
    if (this.archived !== Boolean(card.archived)) patch.archived = this.archived
    return Object.keys(patch).length > 0 ? patch : null
  }

  get schedule(): Schedule {
    return {
      deadline: this.deadline || null,
      deadlineTime: this.deadlineTime || null,
      startDate: this.startDate || null,
      startTime: this.startTime || null,
      deadlineTz: this.deadlineTz || null,
    }
  }

  private schedulePatchFor(card: Card): Schedule | null {
    const file = this.schedule
    const changed = (field: keyof Schedule) => file[field] !== card[field]
    if (!SCHEDULE_FIELDS.some(changed)) return null
    // A bare date edit means a plain date deadline, as it does from old clients.
    const onlyDeadline = SCHEDULE_FIELDS.every(
      (field) => field === "deadline" || !changed(field)
    )
    if (onlyDeadline) return { ...NO_SCHEDULE, deadline: file.deadline }
    return file
  }
}

/** Hand-typed `9:00` reads as `09:00`. */
function time(value: unknown): string {
  const text = str(value)
  return /^\d:\d\d$/.test(text) ? `0${text}` : text
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item, i) => item === b[i])
}
