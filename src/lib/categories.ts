import { Code2, Database, Gamepad2, Palette, PenLine, type LucideIcon } from 'lucide-react'
import type { Category } from './types'

const ICONS: Record<Category, LucideIcon> = {
  Games: Gamepad2,
  Design: Palette,
  Writing: PenLine,
  Data: Database,
  Coding: Code2,
}

export const colorway = (c: Category) => ({ icon: ICONS[c] })
