import { Injectable } from '@nestjs/common';

@Injectable()
export class DashboardService {
  getStats() {
    return {
      balance: 0,
      transactionsToday: 0,
      transactionsMonth: 0,
      transactionsYear: 0,
      pendingAmount: 0,
      qrisVolume: 0,
      successRate: 0,
      dataReady: false,
    };
  }
}
