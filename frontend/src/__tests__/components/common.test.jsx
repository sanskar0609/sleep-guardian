import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import Loading from '../../components/common/Loading';

// Mock react-i18next so components don't need a real i18n provider
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => {
      const map = {
        'common.noData': 'No Data',
        'common.noDataDesc': 'Nothing to display here.',
        'common.systemNotice': 'System Notice',
        'common.error': 'An error occurred.',
        'common.retry': 'Retry',
        'common.initializing': 'Initializing...',
      };
      return map[key] ?? key;
    },
  }),
}));

describe('EmptyState', () => {
  it('renders default title and description from i18n when no props given', () => {
    render(<EmptyState />);
    expect(screen.getByText('No Data')).toBeInTheDocument();
    expect(screen.getByText('Nothing to display here.')).toBeInTheDocument();
  });

  it('renders custom title and description', () => {
    render(<EmptyState title="No residents" description="Register a resident first." />);
    expect(screen.getByText('No residents')).toBeInTheDocument();
    expect(screen.getByText('Register a resident first.')).toBeInTheDocument();
  });

  it('renders action button when provided', () => {
    const btn = <button>Add Resident</button>;
    render(<EmptyState actionButton={btn} />);
    expect(screen.getByText('Add Resident')).toBeInTheDocument();
  });

  it('renders no action button when not provided', () => {
    render(<EmptyState />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('ErrorMessage', () => {
  it('renders default error message when no message prop given', () => {
    render(<ErrorMessage />);
    expect(screen.getByText('An error occurred.')).toBeInTheDocument();
  });

  it('renders custom error message', () => {
    render(<ErrorMessage message="Failed to load residents." />);
    expect(screen.getByText('Failed to load residents.')).toBeInTheDocument();
  });

  it('renders retry button when onRetry prop is provided', () => {
    const onRetry = vi.fn();
    render(<ErrorMessage onRetry={onRetry} />);
    const btn = screen.getByText('Retry');
    expect(btn).toBeInTheDocument();
    fireEvent.click(btn);
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('does not render retry button when onRetry is not provided', () => {
    render(<ErrorMessage />);
    expect(screen.queryByText('Retry')).not.toBeInTheDocument();
  });
});

describe('Loading', () => {
  it('renders a spinner element', () => {
    const { container } = render(<Loading />);
    // Spinner is the animated div
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('shows initializing text in full-page mode', () => {
    render(<Loading fullPage />);
    expect(screen.getByText('Initializing...')).toBeInTheDocument();
  });

  it('does not show text in non-full-page mode', () => {
    render(<Loading />);
    expect(screen.queryByText('Initializing...')).not.toBeInTheDocument();
  });

  it('applies min-h-screen class in fullPage mode', () => {
    const { container } = render(<Loading fullPage />);
    expect(container.firstChild).toHaveClass('min-h-screen');
  });
});
