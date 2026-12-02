import { Compass } from 'lucide-react'
import { Page } from '@/components/Layout'
import { Button, EmptyState } from '@/components/ui'
import { navigate, paths } from '@/lib/router'

export default function NotFound() {
  return (
    <Page>
      <EmptyState icon={Compass} title="This page wandered off" body="The link may be old or mistyped. Head back to the arena." action={<Button onClick={() => navigate(paths.home)}>Back home</Button>} />
    </Page>
  )
}
