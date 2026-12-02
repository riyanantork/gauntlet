import type { Category } from '@/lib/types'

export const H = 3_600_000
export const D = 24 * H
export const M = 60_000

export interface Def {
  n: number
  title: string
  cat: Category
  host: string
  prize: number
  places: number
  /** ms from the reference time. Negative means the deadline already passed. */
  due: number
  /** length of the competition window */
  span: number
  entries: number
  /** explicit leaderboard head: [handle, score out of 1000] */
  top: [string, number][]
  brief: string
  method: string
  criteria: string[]
  tags: string[]
  /** results already published */
  done?: boolean
}
