import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ProblemCard } from './ProblemCard';
import type { ProblemWithReview } from '@/hooks/useProblemsStore';

// "Two Sum" (id 3) exists in neetcode150Problems so URL lookups work correctly
const baseProblem: ProblemWithReview = {
  id: 3,
  name: 'Two Sum',
  url: 'https://leetcode.com/problems/two-sum/',
  neetcodeUrl: 'https://neetcode.io/problems/two-integer-sum',
  difficulty: 'Easy',
  topic: 'Arrays & Hashing',
  order: 3,
  status: 'new',
  reviewData: undefined,
};

const noop = () => {};

describe('ProblemCard', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  // ─── Header action buttons ─────────────────────────────────────────────────

  describe('add / remove today buttons', () => {
    it('renders plus button when onAddToToday is provided', () => {
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={noop}
          onUpdateNotes={noop}
          onAddToToday={vi.fn()}
        />,
      );
      expect(screen.getByTitle("Add to today's queue")).toBeInTheDocument();
    });

    it('calls onAddToToday when plus button is clicked', () => {
      const onAdd = vi.fn();
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={noop}
          onUpdateNotes={noop}
          onAddToToday={onAdd}
        />,
      );
      fireEvent.click(screen.getByTitle("Add to today's queue"));
      expect(onAdd).toHaveBeenCalledOnce();
    });

    it('renders minus button when onRemoveFromToday is provided', () => {
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={noop}
          onUpdateNotes={noop}
          onRemoveFromToday={vi.fn()}
        />,
      );
      expect(screen.getByTitle("Remove from today's queue")).toBeInTheDocument();
    });

    it('calls onRemoveFromToday when minus button is clicked', () => {
      const onRemove = vi.fn();
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={noop}
          onUpdateNotes={noop}
          onRemoveFromToday={onRemove}
        />,
      );
      fireEvent.click(screen.getByTitle("Remove from today's queue"));
      expect(onRemove).toHaveBeenCalledOnce();
    });

    it('does not render plus or minus buttons when neither prop is provided', () => {
      render(<ProblemCard problem={baseProblem} onReview={noop} onUpdateNotes={noop} />);
      expect(screen.queryByTitle("Add to today's queue")).not.toBeInTheDocument();
      expect(screen.queryByTitle("Remove from today's queue")).not.toBeInTheDocument();
    });
  });

  // ─── Retire behavior ───────────────────────────────────────────────────────

  describe('retire behavior', () => {
    it('shows Retire button in expanded Practice tab when problem is not retired', () => {
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={noop}
          onUpdateNotes={noop}
          onRetire={vi.fn()}
          isExpanded
        />,
      );
      expect(screen.getByRole('button', { name: /^retire$/i })).toBeInTheDocument();
    });

    it('opens confirmation dialog when Retire button is clicked', () => {
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={noop}
          onUpdateNotes={noop}
          onRetire={vi.fn()}
          isExpanded
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /^retire$/i }));
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    });

    it('calls onReview with score 5 when retire is confirmed', () => {
      const onReview = vi.fn();
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={onReview}
          onUpdateNotes={noop}
          onRetire={vi.fn()}
          isExpanded
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /^retire$/i }));
      fireEvent.click(screen.getByRole('button', { name: /retire problem/i }));

      expect(onReview).toHaveBeenCalledOnce();
      const [id, score] = onReview.mock.calls[0];
      expect(id).toBe(baseProblem.id);
      expect(score).toBe(5);
    });

    it('calls onRetire with the problem id when retire is confirmed', () => {
      const onRetire = vi.fn();
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={noop}
          onUpdateNotes={noop}
          onRetire={onRetire}
          isExpanded
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /^retire$/i }));
      fireEvent.click(screen.getByRole('button', { name: /retire problem/i }));

      expect(onRetire).toHaveBeenCalledWith(baseProblem.id);
    });

    it('calls onReview before onRetire', () => {
      const callOrder: string[] = [];
      const onReview = vi.fn(() => { callOrder.push('review'); });
      const onRetire = vi.fn(() => { callOrder.push('retire'); });
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={onReview}
          onUpdateNotes={noop}
          onRetire={onRetire}
          isExpanded
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /^retire$/i }));
      fireEvent.click(screen.getByRole('button', { name: /retire problem/i }));

      expect(callOrder).toEqual(['review', 'retire']);
    });

    it('does not call onReview or onRetire when dialog is cancelled', () => {
      const onReview = vi.fn();
      const onRetire = vi.fn();
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={onReview}
          onUpdateNotes={noop}
          onRetire={onRetire}
          isExpanded
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /^retire$/i }));
      fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

      expect(onReview).not.toHaveBeenCalled();
      expect(onRetire).not.toHaveBeenCalled();
    });

    it('shows Unretire button instead of Retire when problem is already retired', () => {
      const retiredProblem: ProblemWithReview = { ...baseProblem, status: 'retired' };
      render(
        <ProblemCard
          problem={retiredProblem}
          onReview={noop}
          onUpdateNotes={noop}
          onRetire={vi.fn()}
          onUnretire={vi.fn()}
          isExpanded
        />,
      );
      expect(screen.queryByRole('button', { name: /^retire$/i })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /unretire/i })).toBeInTheDocument();
    });
  });

  // ─── Scratch notes ─────────────────────────────────────────────────────────

  describe('scratch notes', () => {
    it('renders the Scratch Notes label in the Practice tab', () => {
      render(
        <ProblemCard problem={baseProblem} onReview={noop} onUpdateNotes={noop} isExpanded />,
      );
      expect(screen.getByText('Scratch Notes')).toBeInTheDocument();
    });

    it('renders the scratch notes description text', () => {
      render(
        <ProblemCard problem={baseProblem} onReview={noop} onUpdateNotes={noop} isExpanded />,
      );
      expect(screen.getByText(/jot down ideas/i)).toBeInTheDocument();
    });
  });

  // ─── localStorage draft ────────────────────────────────────────────────────

  describe('localStorage draft restore', () => {
    it('restores time complexity from draft on mount', () => {
      localStorage.setItem(
        'problem-draft-3',
        JSON.stringify({ timeComplexity: 'O(n log n)', spaceComplexity: '', notes: '', scratchNotes: '', codeSolution: '' }),
      );
      render(
        <ProblemCard problem={baseProblem} onReview={noop} onUpdateNotes={noop} isExpanded />,
      );
      expect(screen.getByPlaceholderText('O(n)')).toHaveValue('O(n log n)');
    });

    it('restores space complexity from draft on mount', () => {
      localStorage.setItem(
        'problem-draft-3',
        JSON.stringify({ timeComplexity: '', spaceComplexity: 'O(n)', notes: '', scratchNotes: '', codeSolution: '' }),
      );
      render(
        <ProblemCard problem={baseProblem} onReview={noop} onUpdateNotes={noop} isExpanded />,
      );
      expect(screen.getByPlaceholderText('O(1)')).toHaveValue('O(n)');
    });

    it('clears draft from localStorage after review is submitted', async () => {
      localStorage.setItem(
        'problem-draft-3',
        JSON.stringify({ timeComplexity: 'O(n)', spaceComplexity: '', notes: '', scratchNotes: '', codeSolution: '' }),
      );
      render(
        <ProblemCard problem={baseProblem} onReview={vi.fn()} onUpdateNotes={noop} isExpanded />,
      );
      // Select score 5 ("Perfect") then submit
      fireEvent.click(screen.getByTitle('Perfect'));
      fireEvent.click(screen.getByRole('button', { name: /complete review/i }));

      await waitFor(() => {
        expect(localStorage.getItem('problem-draft-3')).toBeNull();
      });
    });

    it('does not crash when localStorage contains invalid JSON for draft', () => {
      localStorage.setItem('problem-draft-3', 'not-valid-json{{{');
      expect(() =>
        render(<ProblemCard problem={baseProblem} onReview={noop} onUpdateNotes={noop} isExpanded />),
      ).not.toThrow();
    });

    it('clears draft after retire is confirmed', async () => {
      localStorage.setItem(
        'problem-draft-3',
        JSON.stringify({ timeComplexity: 'O(n)', spaceComplexity: '', notes: '', scratchNotes: '', codeSolution: '' }),
      );
      render(
        <ProblemCard
          problem={baseProblem}
          onReview={vi.fn()}
          onUpdateNotes={noop}
          onRetire={vi.fn()}
          isExpanded
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: /^retire$/i }));
      fireEvent.click(screen.getByRole('button', { name: /retire problem/i }));

      await waitFor(() => {
        expect(localStorage.getItem('problem-draft-3')).toBeNull();
      });
    });
  });
});
