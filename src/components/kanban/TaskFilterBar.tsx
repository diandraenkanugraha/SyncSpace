/**
 * Bar filter task board (M6 fase B, US-G1).
 * Presentasional-terkontrol: nilai filter, opsi, dan callback berasal dari BoardClient.
 * Tidak melakukan fetch; penyaringan dilakukan pemanggil dengan filterTasks.
 */

'use client';

import { useState, type ReactNode } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { FilterIcon } from '@hugeicons/core-free-icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PRIORITY_VALUES } from '@/domain/enums/Priority';
import { formatPriority } from '@/lib/utils/kanban';
import { cn } from '@/lib/utils';
import {
  EMPTY_TASK_FILTER,
  buildAssigneeFilterOptions,
  buildColumnFilterOptions,
  buildLabelFilterOptions,
  countActiveFilters,
  type TaskFilterOption,
} from '@/lib/utils/taskFilterUi';
import type { TaskFilter } from '@/lib/utils/taskFilter';

const ALL = 'all';

const DUE_OPTIONS: readonly TaskFilterOption[] = [
  { value: 'overdue', label: 'Terlambat' },
  { value: 'soon', label: 'Segera' },
  { value: 'none', label: 'Tanpa deadline' },
];

interface TaskFilterBarProps {
  filter: TaskFilter;
  onChange: (filter: TaskFilter) => void;
  columns: readonly { id: string; name: string }[];
  labels: readonly { id: string; name: string }[];
  members: readonly { userId: string; displayName: string }[];
  resultCount: number;
  totalCount: number;
}

function FilterField({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 md:grow md:basis-40 gap-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function TaskFilterBar({
  filter,
  onChange,
  columns,
  labels,
  members,
  resultCount,
  totalCount,
}: TaskFilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const activeCount = countActiveFilters(filter);

  const columnOptions = buildColumnFilterOptions(columns);
  const labelOptions = buildLabelFilterOptions(labels);
  const assigneeOptions = buildAssigneeFilterOptions(members);

  function update(patch: Partial<TaskFilter>) {
    onChange({ ...filter, ...patch });
  }

  // Sentinel "all" di UI dipetakan ke undefined agar filterTasks mengabaikan kriteria.
  function fromSelect(value: string): string | undefined {
    return value === ALL ? undefined : value;
  }

  function fromDueSelect(value: string): TaskFilter['due'] {
    if (value === 'overdue' || value === 'soon' || value === 'none') return value;
    return undefined;
  }

  return (
    <section aria-label="Filter task" className="rounded-xl border border-border bg-card/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10 gap-1.5 md:hidden shrink-0"
            aria-expanded={expanded}
            aria-controls="task-filter-fields"
            onClick={() => setExpanded((value) => !value)}
          >
            <HugeiconsIcon icon={FilterIcon} className="size-4" />
            Filter
            {activeCount > 0 && (
              <Badge variant="secondary" className="h-5 px-1.5 text-xs font-mono tabular-nums font-normal">
                {activeCount}
              </Badge>
            )}
          </Button>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            <span className="font-semibold font-mono tabular-nums text-foreground">{resultCount}</span> dari{' '}
            <span className="font-mono tabular-nums">{totalCount}</span> task
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-10 shrink-0"
          disabled={activeCount === 0}
          onClick={() => onChange(EMPTY_TASK_FILTER)}
        >
          Reset filter
        </Button>
      </div>

      <div
        id="task-filter-fields"
        className={cn(
          'mt-3 gap-3',
          expanded
            ? 'grid grid-cols-1 sm:grid-cols-2 md:flex md:flex-wrap md:items-end'
            : 'hidden md:flex md:flex-wrap md:items-end',
        )}
      >
        <FilterField id="task-filter-q" label="Cari judul">
          <Input
            id="task-filter-q"
            type="search"
            className="h-10"
            placeholder="Cari judul task..."
            maxLength={100}
            value={filter.q ?? ''}
            onChange={(event) => update({ q: event.target.value })}
          />
        </FilterField>

        <FilterField id="task-filter-column" label="Status / Kolom">
          <Select
            value={filter.column ?? ALL}
            onValueChange={(value) => update({ column: fromSelect(value) })}
          >
            <SelectTrigger id="task-filter-column" className="h-10 w-full rounded-full bg-secondary px-3">
              <SelectValue placeholder="Semua status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua status</SelectItem>
              {columnOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField id="task-filter-label" label="Label">
          <Select
            value={filter.label ?? ALL}
            onValueChange={(value) => update({ label: fromSelect(value) })}
          >
            <SelectTrigger id="task-filter-label" className="h-10 w-full rounded-full bg-secondary px-3">
              <SelectValue placeholder="Semua label" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua label</SelectItem>
              {labelOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField id="task-filter-priority" label="Prioritas">
          <Select
            value={filter.priority ?? ALL}
            onValueChange={(value) => update({ priority: fromSelect(value) })}
          >
            <SelectTrigger id="task-filter-priority" className="h-10 w-full rounded-full bg-secondary px-3">
              <SelectValue placeholder="Semua prioritas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua prioritas</SelectItem>
              {PRIORITY_VALUES.map((priority) => (
                <SelectItem key={priority} value={priority}>
                  {formatPriority(priority)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField id="task-filter-due" label="Deadline">
          <Select
            value={filter.due ?? ALL}
            onValueChange={(value) => update({ due: fromDueSelect(value) })}
          >
            <SelectTrigger id="task-filter-due" className="h-10 w-full rounded-full bg-secondary px-3">
              <SelectValue placeholder="Semua" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua</SelectItem>
              {DUE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField id="task-filter-assignee" label="Assignee">
          <Select
            value={filter.assignee ?? ALL}
            onValueChange={(value) => update({ assignee: fromSelect(value) })}
          >
            <SelectTrigger id="task-filter-assignee" className="h-10 w-full rounded-full bg-secondary px-3">
              <SelectValue placeholder="Semua assignee" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua assignee</SelectItem>
              {assigneeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
      </div>
    </section>
  );
}
