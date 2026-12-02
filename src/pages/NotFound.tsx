import { Compass } from 'lucide-react'
import { Page } from '@/components/Layout'
import { Button, EmptyState } from '@/components/ui'
import { navigate, paths } from '@/lib/router'

export default function NotFound() {
  return (
    <Page>
      <EmptyState icon={Compass} title="No page at this address" body="The link may be old or mistyped. Try the bounty list or head back home." action={<Button onClick={() => navigate(paths.home)}>Back home</Button>} />
    </Page>
  )
}
