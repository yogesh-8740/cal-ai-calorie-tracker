export const ENTITLEMENT_ID = 'premium'

export function configureRevenueCat() {
  console.log('[RevenueCat] Web stub configured.')
}

export async function loginRevenueCat(userId: string) {
  console.log('[RevenueCat] Web stub login:', userId)
}

export async function logoutRevenueCat() {
  console.log('[RevenueCat] Web stub logout.')
}

export function isRCPremium(customerInfo: any): boolean {
  return true // default to true on web for premium presentation
}

export async function fetchOfferings(): Promise<any> {
  return null
}

export async function fetchCustomerInfo(): Promise<any> {
  return null
}

export async function purchasePackage(pkg: any): Promise<any> {
  return null
}

export async function restorePurchases(): Promise<any> {
  return null
}
