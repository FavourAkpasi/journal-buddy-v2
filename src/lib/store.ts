import { create } from 'zustand'

interface AppState {
    // Placeholder for now
    isLoading: boolean
    setIsLoading: (isLoading: boolean) => void
}

export const useStore = create<AppState>((set) => ({
    isLoading: false,
    setIsLoading: (isLoading) => set({ isLoading }),
}))
