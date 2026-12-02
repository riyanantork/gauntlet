import { toast } from 'sonner'
import { friendlyError, isRejection } from './escrow'

/** Runs a wallet action with a pending toast, a friendly error, and a quiet exit when the user cancels. */
export async function runTx<T>(msg: { pending: string; success: string }, fn: () => Promise<T>): Promise<T | undefined> {
  const id = toast.loading(msg.pending)
  try {
    const result = await fn()
    toast.success(msg.success, { id })
    return result
  } catch (e) {
    if (isRejection(e)) toast.dismiss(id)
    else toast.error(friendlyError(e), { id })
    return undefined
  }
}
