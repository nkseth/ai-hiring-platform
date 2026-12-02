'use client';

import * as React from 'react';
import type { Table } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose
} from '@/components/ui/dialog';
import { DataTableGlobalSearch } from '@/components/ui/table/data-table-global-search';
import { DataTableToolbarFilter } from '@/components/ui/table/data-table-toolbar-filter';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

interface AdvancedFilterDialogProps<TData> {
    table: Table<TData>;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    globalSearch: string;
    onGlobalSearchChange?: (value: string) => void;
}

export function AdvancedFilterDialog<TData>({
    table,
    open,
    onOpenChange,
    globalSearch,
    onGlobalSearchChange
}: AdvancedFilterDialogProps<TData>) {
    const [localFilters, setLocalFilters] = React.useState<Record<string, unknown>>({});
    const [localGlobalSearch, setLocalGlobalSearch] = React.useState(globalSearch);

    // Initialize local filters from table state when dialog opens
    React.useEffect(() => {
        if (open) {
            const currentFilters: Record<string, unknown> = {};
            table.getState().columnFilters.forEach((filter) => {
                currentFilters[filter.id] = filter.value;
            });
            setLocalFilters(currentFilters);
            setLocalGlobalSearch(globalSearch);
        }
    }, [open, table, globalSearch]);

    const handleApply = () => {
        // Apply all local filters to the table
        Object.entries(localFilters).forEach(([columnId, value]) => {
            table.getColumn(columnId)?.setFilterValue(value);
        });

        // Also clear filters that are not in localFilters but are in table state?
        // Or rather, we should iterate over all columns and set their value.
        // But `localFilters` only contains what we tracked.
        // Better: iterate over all filterable columns.
        table.getAllColumns().filter(col => col.getCanFilter()).forEach(col => {
            const newValue = localFilters[col.id];
            // If newValue is undefined, it clears the filter.
            // But we need to be careful if localFilters doesn't have the key, does it mean undefined?
            // Yes, if we initialized it correctly.
            // But if we only initialized with *active* filters, then missing keys mean undefined (cleared).
            // However, if we initialized with active filters, we need to make sure we don't miss clearing filters that were removed.
            // So yes, iterating over all columns and setting value from localFilters (or undefined) is correct.
            col.setFilterValue(newValue);
        });

        if (onGlobalSearchChange) {
            onGlobalSearchChange(localGlobalSearch);
        }

        onOpenChange(false);
    };

    const handleReset = () => {
        setLocalFilters({});
        setLocalGlobalSearch('');
    };

    const columns = table.getAllColumns().filter((column) => column.getCanFilter());

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg flex flex-col max-h-[85vh]">
                <DialogHeader>
                    <DialogTitle>Filters</DialogTitle>
                </DialogHeader>

                <div className="flex flex-col gap-4 py-4 flex-1 overflow-hidden">
                    {/* Global Search - Deferred */}
                    {onGlobalSearchChange && (
                        <div className="space-y-2">
                            <span className="text-sm font-medium">Global Search</span>
                            <DataTableGlobalSearch
                                value={localGlobalSearch}
                                onChange={setLocalGlobalSearch}
                                className="w-full"
                            />
                        </div>
                    )}

                    <Separator />

                    <ScrollArea className="flex-1 -mr-4 pr-4">
                        <div className="flex flex-col gap-4">
                            {columns.map((column) => (
                                <div key={column.id} className="space-y-2">
                                    <span className="text-sm font-medium">
                                        {column.columnDef.meta?.label ?? column.id}
                                    </span>
                                    <div className="flex">
                                        <DataTableToolbarFilter
                                            column={column}
                                            value={localFilters[column.id]}
                                            onValueChange={(val) =>
                                                setLocalFilters((prev) => ({ ...prev, [column.id]: val }))
                                            }
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                </div>

                <DialogFooter className="flex flex-row items-center justify-between gap-2">
                    <Button variant="outline" onClick={handleReset} type="button">
                        Reset All
                    </Button>
                    <Button onClick={handleApply} type="button">Apply Filters</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
