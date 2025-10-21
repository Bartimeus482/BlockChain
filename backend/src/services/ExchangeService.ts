/*import { ApiResponse, ConvertRequest, SetExchangeRateRequest, TransactionResult } from "../types/contrats";
import { BlockchainService } from "./BlockchainService";

export class ExchangeService {
  constructor(private blockchain: BlockchainService) {}

  async setExchangeRate(request: SetExchangeRateRequest): Promise<ApiResponse<TransactionResult>> {
    try {
      // D'abord définir le taux
      const rateResult = await this.blockchain.executeTransaction(
        this.blockchain.exchange,
        'setExchangeRate',
        [request.currency, request.rate]
      );

      // Ensuite définir le spread
      await this.blockchain.executeTransaction(
        this.blockchain.exchange,
        'setSpread',
        [request.currency, request.spreadBps]
      );

      return {
        success: true,
        data: rateResult,
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  async convertToToken(request: ConvertRequest): Promise<ApiResponse<TransactionResult>> {
    try {
      const result = await this.blockchain.executeTransaction(
        this.blockchain.exchange,
        'convertToToken',
        [request.currency, request.amount]
      );

      return {
        success: true,
        data: result,
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  async convertFromToken(request: ConvertRequest): Promise<ApiResponse<TransactionResult>> {
    try {
      const result = await this.blockchain.executeTransaction(
        this.blockchain.exchange,
        'convertFromToken',
        [request.currency, request.amount]
      );

      return {
        success: true,
        data: result,
        timestamp: Date.now()
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }
}*/