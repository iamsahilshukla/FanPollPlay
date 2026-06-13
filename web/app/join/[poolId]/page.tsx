import { Suspense } from 'react'
import { JoinPage } from '@/components/join-page'

export default function JoinViaLink({ params }: { params: { poolId: string } }) {
  return (
    <Suspense>
      <JoinPage defaultPoolId={params.poolId} />
    </Suspense>
  )
}
