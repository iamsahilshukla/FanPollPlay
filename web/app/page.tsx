import { Suspense } from 'react'
import { JoinPage } from '@/components/join-page'

export default function Page() {
  return (
    <Suspense>
      <JoinPage />
    </Suspense>
  )
}
