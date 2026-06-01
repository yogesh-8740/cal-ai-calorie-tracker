import React, { createContext, useContext, useState } from 'react'

type SubscriptionContextType = {
  isPremium: boolean
  isLoading: boolean
  offerings: any
  customerInfo: any
  purchase: (pkg: any) => Promise<{ success: boolean; error?: string }>
  restore: () => Promise<{ success: boolean; error?: string }>
  refresh: () => Promise<void>
}

const SubscriptionContext = createContext<SubscriptionContextType>({
  isPremium:    true, // Premium enabled on Web for full demo showcase
  isLoading:    false,
  offerings:    null,
  customerInfo: null,
  purchase:     async () => ({ success: true }),
  restore:      async () => ({ success: true }),
  refresh:      async () => {},
})

export function useSubscription() {
  return useContext(SubscriptionContext)
}

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const [isPremium] = useState(true)
  const [isLoading] = useState(false)

  return (
    <SubscriptionContext.Provider
      value={{
        isPremium,
        isLoading,
        offerings: null,
        customerInfo: null,
        purchase: async () => ({ success: true }),
        restore: async () => ({ success: true }),
        refresh: async () => {},
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  )
}
