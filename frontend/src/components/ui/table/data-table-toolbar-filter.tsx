'use client';

import * as React from 'react';
import type { Column } from '@tanstack/react-table';

import { DataTableDateFilter } from '@/components/ui/table/data-table-date-filter';
import { DataTableFacetedFilter } from '@/components/ui/table/data-table-faceted-filter';
import { DataTableSliderFilter } from '@/components/ui/table/data-table-slider-filter';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface DataTableToolbarFilterProps<TData> {
    column: Column<TData>;
    value?: unknown;
    onValueChange?: (value: unknown) => void;
}

export function DataTableToolbarFilter<TData>({
    column,
    value,
    onValueChange
}: DataTableToolbarFilterProps<TData>) {
    const columnMeta = column.columnDef.meta;
    const isControlled = onValueChange !== undefined;

    const columnProxy = React.useMemo(() => {
        if (!isControlled) return column;

        const proxy = Object.create(column);
        proxy.getFilterValue = () => value;
        proxy.setFilterValue = (val: unknown) => onValueChange?.(val);

        return proxy as Column<TData, unknown>;
    }, [column, isControlled, value, onValueChange]);

    if (!columnMeta?.variant) return null;

    switch (columnMeta.variant) {
        case 'text':
            return (
                <Input
                    placeholder={columnMeta.placeholder ?? columnMeta.label}
                    value={(isControlled ? value : column.getFilterValue()) as string ?? ''}
                    onChange={(event) => columnProxy.setFilterValue(event.target.value)}
                    className='h-8 w-40 lg:w-56'
                />
            );

        case 'number':
            return (
                <div className='relative'>
                    <Input
                        type='number'
                        inputMode='numeric'
                        placeholder={columnMeta.placeholder ?? columnMeta.label}
                        value={(isControlled ? value : column.getFilterValue()) as string ?? ''}
                        onChange={(event) => columnProxy.setFilterValue(event.target.value)}
                        className={cn('h-8 w-[120px]', columnMeta.unit && 'pr-8')}
                    />
                    {columnMeta.unit && (
                        <span className='bg-accent text-muted-foreground absolute top-0 right-0 bottom-0 flex items-center rounded-r-md px-2 text-sm'>
                            {columnMeta.unit}
                        </span>
                    )}
                </div>
            );

        case 'range':
            return (
                <DataTableSliderFilter
                    column={columnProxy}
                    title={columnMeta.label ?? column.id}
                />
            );

        case 'date':
        case 'dateRange':
            return (
                <DataTableDateFilter
                    column={columnProxy}
                    title={columnMeta.label ?? column.id}
                    multiple={columnMeta.variant === 'dateRange'}
                />
            );

        case 'select':
        case 'multiSelect':
            return (
                <DataTableFacetedFilter
                    column={columnProxy}
                    title={columnMeta.label ?? column.id}
                    options={columnMeta.options ?? []}
                    multiple={columnMeta.variant === 'multiSelect'}
                />
            );

        default:
            return null;
    }
}
