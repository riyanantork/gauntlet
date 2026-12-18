import { Code2, Database, Gamepad2, Palette, PenLine, type LucideIcon } from 'lucide-react'
import type { Category } from './types'

export interface Colorway {
  icon: LucideIcon
  /** poster background gradient */
  from: string
  to: string
  /** big accent used for shapes */
  accent: string
  /** readable ink on the poster */
  ink: string
  chip: string
  /** readable text colour on the chip */
  chipInk: string
}

export const COLORWAYS: Record<Category, Colorway> = {
  Games: { icon: Gamepad2, from: '#5B2BFF', to: '#FF3D9A', accent: '#C6FF3D', ink: '#FFFFFF', chip: '#C6FF3D', chipInk: '#0B0A12' },
  Design: { icon: Palette, from: '#FF3D77', to: '#FF9A1F', accent: '#FFF2A8', ink: '#FFFFFF', chip: '#FFF2A8', chipInk: '#0B0A12' },
  Writing: { icon: PenLine, from: '#FFB21F', to: '#FF5B3D', accent: '#2A0E3F', ink: '#1E0B2E', chip: '#2A0E3F', chipInk: '#FFFFFF' },
  Data: { icon: Database, from: '#0EA5E9', to: '#4F46E5', accent: '#7CF5E1', ink: '#FFFFFF', chip: '#7CF5E1', chipInk: '#0B0A12' },
  Coding: { icon: Code2, from: '#12B76A', to: '#0B5B66', accent: '#C6FF3D', ink: '#FFFFFF', chip: '#C6FF3D', chipInk: '#0B0A12' },
}

export const colorway = (c: Category) => COLORWAYS[c]
