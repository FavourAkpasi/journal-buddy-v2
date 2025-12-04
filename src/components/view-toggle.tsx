'use client'

import { LayoutGrid, List } from 'lucide-react'
import { Button } from '@/components/ui/button'

type ViewMode = 'grid' | 'list'

interface ViewToggleProps {
    view: ViewMode
    onViewChange: (view: ViewMode) => void
}

export function ViewToggle({ view, onViewChange }: ViewToggleProps) {
    return (
        <div className="flex items-center gap-1 border rounded-lg p-1">
            <Button
                variant={view === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onViewChange('grid')}
                className="h-8 w-8 p-0"
            >
                <LayoutGrid className="h-4 w-4" />
                <span className="sr-only">Grid view</span>
            </Button>
            <Button
                variant={view === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onViewChange('list')}
                className="h-8 w-8 p-0"
            >
                <List className="h-4 w-4" />
                <span className="sr-only">List view</span>
            </Button>
        </div>
    )
}
