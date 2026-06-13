import { render, screen } from '@testing-library/react'
import { MatchRow } from '@/components/match-row'

const match = {
  matchId: 'm1',
  homeTeam: { id: 'h', name: 'Brazil' },
  awayTeam: { id: 'a', name: 'Argentina' },
  kickoffTime: new Date(Date.now() + 3_600_000).toISOString(),
  competition: 'WC2026',
  stage: 'Group B',
  status: 'PRE' as const,
}

it('renders team names and PRE status', () => {
  render(<MatchRow match={match} pick={null} onClick={jest.fn()} />)
  expect(screen.getByText(/Brazil vs Argentina/)).toBeInTheDocument()
  expect(screen.getByText('PRE')).toBeInTheDocument()
})

it('shows green pick badge when pick submitted', () => {
  const pick = { result: 'HOME' as const, exactScore: null, submittedAt: new Date().toISOString() }
  render(<MatchRow match={match} pick={pick} onClick={jest.fn()} />)
  expect(screen.getByText(/HOME ✓/)).toBeInTheDocument()
})

it('shows dashed PICK badge when no pick', () => {
  render(<MatchRow match={match} pick={null} onClick={jest.fn()} />)
  expect(screen.getByText('PICK')).toBeInTheDocument()
})
