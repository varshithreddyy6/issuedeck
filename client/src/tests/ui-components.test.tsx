import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PriorityBadge, StatusBadge, TypeBadge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Pagination } from '../components/ui/Pagination';
import { EmptyState } from '../components/ui/EmptyState';
import { renderWithProviders } from './test-utils';

describe('StatusBadge / PriorityBadge / TypeBadge', () => {
  it('renders human labels with the right modifier classes', () => {
    const { container: statusContainer } = renderWithProviders(<StatusBadge status="in_progress" />);
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(statusContainer.querySelector('.badge--in_progress')).toBeTruthy();

    const { container: priorityContainer } = renderWithProviders(<PriorityBadge priority="urgent" />);
    expect(screen.getByText('Urgent')).toBeInTheDocument();
    expect(priorityContainer.querySelector('.badge--urgent')).toBeTruthy();

    const { container: typeContainer } = renderWithProviders(<TypeBadge type="bug" />);
    expect(screen.getByText('Bug')).toBeInTheDocument();
    expect(typeContainer.querySelector('.badge--type')).toBeTruthy();
  });
});

describe('Pagination', () => {
  it('disables prev on the first page and next on the last', () => {
    const onChange = vi.fn();
    renderWithProviders(
      <Pagination page={1} totalPages={3} total={25} limit={10} onChange={onChange} />,
    );

    expect(screen.getByText(/showing 1–10 of 25 issues/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous page/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next page/i })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: /next page/i }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('disables next on the last page', () => {
    renderWithProviders(
      <Pagination page={3} totalPages={3} total={25} limit={10} onChange={() => {}} />,
    );
    expect(screen.getByRole('button', { name: /next page/i })).toBeDisabled();
  });

  it('renders nothing when there are no results', () => {
    const { container } = renderWithProviders(
      <Pagination page={1} totalPages={0} total={0} limit={10} onChange={() => {}} />,
    );
    expect(container.querySelector('.pagination')).toBeNull();
  });
});

describe('ConfirmDialog', () => {
  it('renders nothing when closed', () => {
    renderWithProviders(
      <ConfirmDialog
        open={false}
        title="Delete this issue?"
        message="Are you sure?"
        onConfirm={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('fires onConfirm and onCancel from the buttons', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    renderWithProviders(
      <ConfirmDialog
        open
        title="Delete this issue?"
        message="This cannot be undone."
        confirmLabel="Delete issue"
        destructive
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete issue' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('cancels on Escape', () => {
    const onCancel = vi.fn();
    renderWithProviders(
      <ConfirmDialog
        open
        title="Delete this issue?"
        message="Are you sure?"
        onConfirm={() => {}}
        onCancel={onCancel}
      />,
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('EmptyState', () => {
  it('renders title, description and action', () => {
    renderWithProviders(
      <EmptyState
        title="No issues yet"
        description="Create your first issue."
        action={<button type="button">Create issue</button>}
      />,
    );

    expect(screen.getByText('No issues yet')).toBeInTheDocument();
    expect(screen.getByText('Create your first issue.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create issue' })).toBeInTheDocument();
  });
});
