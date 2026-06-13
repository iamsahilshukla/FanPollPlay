import { render, screen } from '@testing-library/react'
import { Providers } from '@/components/providers'

it('renders children without crashing', () => {
  render(
    <Providers>
      <div data-testid="child">hello</div>
    </Providers>,
  )
  expect(screen.getByTestId('child')).toBeInTheDocument()
})
