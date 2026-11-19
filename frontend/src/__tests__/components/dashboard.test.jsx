import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Users } from 'lucide-react';
import SleepStatusBadge from '../../components/dashboard/SleepStatusBadge';
import StatCard from '../../components/dashboard/StatCard';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => {
      const map = {
        'common.statuses.sleeping': 'Sleeping',
        'common.statuses.awake': 'Awake',
        'common.statuses.offline': 'Offline',
        'common.statuses.standby': 'Standby',
      };
      return map[key] ?? key;
    },
  }),
}));

describe('SleepStatusBadge', () => {
  it('shows "Sleeping" label for SLEEPING status', () => {
    render(<SleepStatusBadge status="SLEEPING" />);
    expect(screen.getByText('Sleeping')).toBeInTheDocument();
  });

  it('shows "Awake" label for AWAKE status', () => {
    render(<SleepStatusBadge status="AWAKE" />);
    expect(screen.getByText('Awake')).toBeInTheDocument();
  });

  it('shows "Offline" label for OFFLINE status', () => {
    render(<SleepStatusBadge status="OFFLINE" />);
    expect(screen.getByText('Offline')).toBeInTheDocument();
  });

  it('shows "Standby" label for UNKNOWN status', () => {
    render(<SleepStatusBadge status="UNKNOWN" />);
    expect(screen.getByText('Standby')).toBeInTheDocument();
  });

  it('falls back to Standby for unrecognized status', () => {
    render(<SleepStatusBadge status="SOME_RANDOM_STATE" />);
    expect(screen.getByText('Standby')).toBeInTheDocument();
  });

  it('is case-insensitive for status prop', () => {
    render(<SleepStatusBadge status="sleeping" />);
    expect(screen.getByText('Sleeping')).toBeInTheDocument();
  });

  it('defaults to Standby when status is null', () => {
    render(<SleepStatusBadge status={null} />);
    expect(screen.getByText('Standby')).toBeInTheDocument();
  });
});

describe('StatCard', () => {
  it('renders title and value', () => {
    render(<StatCard title="Total Residents" value={12} icon={Users} color="blue" />);
    expect(screen.getByText('Total Residents')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('renders 0 when value is undefined', () => {
    render(<StatCard title="Alerts" value={undefined} icon={Users} />);
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('renders trend label when provided', () => {
    render(<StatCard title="Residents" value={5} icon={Users} trend="+2 today" />);
    expect(screen.getByText('+2 today')).toBeInTheDocument();
  });

  it('renders without trend when not provided', () => {
    const { container } = render(<StatCard title="Residents" value={5} icon={Users} />);
    expect(container.querySelector('.text-emerald-600')).not.toBeInTheDocument();
  });

  it('renders string values', () => {
    render(<StatCard title="Status" value="Active" icon={Users} />);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });
});
