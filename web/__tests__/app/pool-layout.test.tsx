import { render, screen } from '@testing-library/react'
import PoolLayout from '@/app/pools/[poolId]/layout'
import { Providers } from '@/components/providers'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  useParams: () => ({ poolId: 'pool-123' }),
  usePathname: () => '/pools/pool-123',
}))

jest.mock('@/lib/hooks/use-pool', () => ({
  usePool: () => ({ data: { name: 'Test Pool' }, isLoading: false }),
}))

jest.mock('@/lib/auth', () => ({
  getToken: () => 'test-token',
  setToken: jest.fn(),
  clearToken: jest.fn(),
  getAdminToken: () => null,
  setAdminToken: jest.fn(),
  clearAdminToken: jest.fn(),
}))

it('renders children inside the layout', () => {
  render(
    <Providers>
      <PoolLayout>
        <div data-testid="child">content</div>
      </PoolLayout>
    </Providers>,
  )
  expect(screen.getByTestId('child')).toBeInTheDocument()
})
