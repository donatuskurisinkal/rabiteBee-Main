// hooks/useDeliveryCharge.ts

import { useState, useCallback } from 'react'
import { supabase } from '../../supabaseClient'
import { useAuthStore } from '../stores/useAuthStore'


export interface DeliveryChargeParams {
  distanceKm: number
  /** optional ISO timestamp; defaults to now */
  timestamp?: string
}

export function useDeliveryCharge() {
  const [charge, setCharge] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tenantId = useAuthStore((state) => state.tenantId);

  const calculate = useCallback(
    async (params: DeliveryChargeParams) => {
      setLoading(true)
      setError(null)

      try {
        const body = {
          distanceKm: params.distanceKm,
          tenantId: tenantId,
          timestamp: params.timestamp ?? new Date().toISOString(),
        }

        const { data, error: fnError } = await supabase.functions.invoke<{
          charge: number
        }>('calculate-delivery-charge', { body })

        if (fnError) {
          throw new Error(fnError.message)
        }
        if (!data || typeof data.charge !== 'number') {
          throw new Error('Invalid response from server')
        }

        console.log("charge", data.charge);
        setCharge(data.charge)
      } catch (err: any) {
        console.error('calculateDeliveryCharge hook error:', err)
        setError(err.message ?? 'Unknown error')
        setCharge(null)
      } finally {
        setLoading(false)
      }
    },
    []
  )

  return { charge, loading, error, calculate }
}
