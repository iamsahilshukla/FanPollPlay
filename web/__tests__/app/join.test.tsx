import { render, screen } from '@testing-library/react'
import { Providers } from '@/components/providers'
import JoinPage from '@/app/page'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useParams: () => ({}),
  useSearchParams: () => ({ get: () => null }),
}))

it('renders the join form', () => {
  render(<Providers><JoinPage /></Providers>)
  expect(screen.getByText(/join a pool/i)).toBeInTheDocument()
})
