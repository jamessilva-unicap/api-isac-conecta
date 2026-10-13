import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service.js';

@Injectable()
export class ImpactService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async getDashboard() {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('payments')
      .select('isac_share')
      .eq('status', 'paid');

    if (error) {
      throw error;
    }

    const total = (data ?? []).reduce(
      (sum, payment) => sum + Number(payment.isac_share ?? 0),
      0,
    );
    const goal = 2000;

    return {
      current_revenue: total,
      goal,
      progress_percentage: (total / goal) * 100,
    };
  }
}
