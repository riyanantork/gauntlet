import { lazy, Suspense } from 'react'
import { Footer, Header, Page } from '@/components/Layout'
import { WalletProvider } from '@/components/wallet'
import { Skeleton } from '@/components/ui'
import { AppDataProvider } from '@/hooks/context'
import { parseRoute, usePath } from '@/lib/router'
import Home from '@/pages/Home'
import Browse from '@/pages/Browse'

const BountyDetail = lazy(() => import('@/pages/BountyDetail'))
const SubmitEntry = lazy(() => import('@/pages/SubmitEntry'))
const CreateBounty = lazy(() => import('@/pages/CreateBounty'))
const Profile = lazy(() => import('@/pages/Profile'))
const Results = lazy(() => import('@/pages/Results'))
const HowItWorks = lazy(() => import('@/pages/HowItWorks'))
const NotFound = lazy(() => import('@/pages/NotFound'))

function Fallback() {
  return (
    <Page className="space-y-4">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-64 w-full" />
    </Page>
  )
}

function Routes() {
  const route = parseRoute(usePath())
  switch (route.name) {
    case 'home':
      return <Home />
    case 'browse':
      return <Browse />
    case 'bounty':
      return <BountyDetail id={route.id!} />
    case 'submit':
      return <SubmitEntry id={route.id!} />
    case 'create':
      return <CreateBounty />
    case 'profile':
      return <Profile id={route.id!} />
    case 'results':
      return <Results />
    case 'how':
      return <HowItWorks />
    default:
      return <NotFound />
  }
}

export default function App() {
  return (
    <WalletProvider>
      <AppDataProvider>
        <div className="flex min-h-dvh flex-col">
          <Header />
          <div className="flex-1">
            <Suspense fallback={<Fallback />}>
              <Routes />
            </Suspense>
          </div>
          <Footer />
        </div>
      </AppDataProvider>
    </WalletProvider>
  )
}
