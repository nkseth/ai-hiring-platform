import { create } from "zustand"
import { persist } from "zustand/middleware"

type JoinOrganizationState = {
  callbackUrl: string | null
  setCallbackUrl: (url: string) => void
  getCallbackUrl: () => string | null
  clearCallbackUrl: () => void
}

export const useJoinOrganizationStore = create<JoinOrganizationState>()(
  persist(
    (set, get) => ({
      callbackUrl: null,
      setCallbackUrl: (url) => set({ callbackUrl: url }),
      getCallbackUrl: () => get().callbackUrl,
      clearCallbackUrl: () => set({ callbackUrl: null }),
    }),
    {
      name: "join-organization-storage",
    },
  ),
)
