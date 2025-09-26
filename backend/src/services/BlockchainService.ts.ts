import { ethers, Contract, Wallet, JsonRpcProvider } from 'ethers';
import { ABIS, CONTRACT_ADDRESSES, NETWORKS, DEFAULT_CONFIG } from '../config/contracts';
import { TransactionResult } from '../types/contrats';

export class BlockchainService {
  private provider: JsonRpcProvider;
  private signer?: Wallet;
  private contracts: { [key: string]: Contract } = {};

  constructor(networkName: string = 'sepolia', privateKey?: string) {
    // Initialiser le provider
    const network = NETWORKS[networkName as keyof typeof NETWORKS];
    if (!network) {
      throw new Error(`Network ${networkName} not supported`);
    }

    this.provider = new JsonRpcProvider(network.rpcUrl);

    // Initialiser le signer si une clé privée est fournie
    if (privateKey) {
      this.signer = new Wallet(privateKey, this.provider);
    }

    // Initialiser les contrats
    this.initializeContracts();
  }

  private initializeContracts(): void {
    const signerOrProvider = this.signer || this.provider;

    console.log('🔍 Initialisation des contrats...');
    console.log('CONTRACT_ADDRESSES:', CONTRACT_ADDRESSES);

    Object.entries(CONTRACT_ADDRESSES).forEach(([name, address]) => {
    console.log(`${name}: "${address}" (length: ${address.length})`);
    // Vérifiez les caractères invisibles
    const cleaned = address.replace(/[^\x20-\x7E]/g, '?');
    if (cleaned !== address) {
      console.error(`❌ Caractères invisibles détectés dans ${name}: ${cleaned}`);
    }
  });
    this.contracts = {
      testToken: new Contract(CONTRACT_ADDRESSES.testToken, ABIS.TestToken, signerOrProvider),
      userManager: new Contract(CONTRACT_ADDRESSES.userManager, ABIS.UserManager, signerOrProvider),
      multiWallet: new Contract(CONTRACT_ADDRESSES.multiWallet, ABIS.MultiWallet, signerOrProvider),
      treasury: new Contract(CONTRACT_ADDRESSES.treasury, ABIS.TreasuryContract, signerOrProvider),
      exchange: new Contract(CONTRACT_ADDRESSES.exchange, ABIS.ExchangeContract, signerOrProvider),
      escrow: new Contract(CONTRACT_ADDRESSES.escrow, ABIS.EscrowServiceOTP, signerOrProvider)
    };
  }

  // Getters pour accéder aux contrats
  get testToken(): Contract { return this.contracts.testToken; }
  get userManager(): Contract { return this.contracts.userManager; }
  get multiWallet(): Contract { return this.contracts.multiWallet; }
  get treasury(): Contract { return this.contracts.treasury; }
  get exchange(): Contract { return this.contracts.exchange; }
  get escrow(): Contract { return this.contracts.escrow; }

  // Méthodes utilitaires
  async getGasPrice(): Promise<bigint> {
    return await this.provider.getFeeData().then(data => data.gasPrice || BigInt(DEFAULT_CONFIG.gasPrice));
  }

  async estimateGas(contract: Contract, methodName: string, args: any[]): Promise<bigint> {
    try {
      return await contract[methodName].estimateGas(...args);
    } catch (error) {
      console.warn(`Gas estimation failed for ${methodName}:`, error);
      return BigInt(DEFAULT_CONFIG.gasLimit);
    }
  }

  async executeTransaction(contract: Contract, methodName: string, args: any[], overrides?: any): Promise<TransactionResult> {
    if (!this.signer) {
      throw new Error('Signer required for transactions');
    }

    try {
      const gasLimit = await this.estimateGas(contract, methodName, args);
      const gasPrice = await this.getGasPrice();

      const tx = await contract[methodName](...args, {
        gasLimit: gasLimit + BigInt(50000), // Ajouter une marge
        gasPrice,
        ...overrides
      });

      const receipt = await tx.wait(DEFAULT_CONFIG.confirmations);

      return {
        hash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed,
        status: receipt.status
      };
    } catch (error) {
      console.error(`Transaction failed for ${methodName}:`, error);
      throw error;
    }
  }

  async callView(contract: Contract, methodName: string, args: any[] = []): Promise<any> {
    try {
      return await contract[methodName](...args);
    } catch (error) {
      console.error(`View call failed for ${methodName}:`, error);
      throw error;
    }
  }

  // Méthodes pour changer de signer
  setSigner(privateKey: string): void {
    this.signer = new Wallet(privateKey, this.provider);
    this.initializeContracts();
  }

  // Retirer le signer
  removeSigner(): void {
    this.signer = undefined;
    this.initializeContracts();
  }

  // Méthodes pour les événements
  async getEvents(contractName: string,eventName: string,fromBlock: number = 0,toBlock: number | string = 'latest'): Promise<any[]> {
    const contract = this.contracts[contractName];
    if (!contract) {
      throw new Error(`Contract ${contractName} not found`);
    }

    const filter = contract.filters[eventName]?.();
    if (!filter) {
      throw new Error(`Event ${eventName} not found on contract ${contractName}`);
    }

    return await contract.queryFilter(filter, fromBlock, toBlock);
  }

  // Utilitaire pour convertir les montants
  parseEther(value: string): bigint {
    return ethers.parseEther(value);
  }

  formatEther(value: bigint): string {
    return ethers.formatEther(value);
  }

  // Utilitaire pour les hash
  keccak256(data: string): string {
    return ethers.keccak256(ethers.toUtf8Bytes(data));
  }

  // Vérifier la connexion
  async isConnected(): Promise<boolean> {
    try {
      await this.provider.getBlockNumber();
      return true;
    } catch {
      return false;
    }
  }

  // Obtenir l'adresse du signer
  getSignerAddress(): string | null {
    return this.signer?.address || null;
  }

  // Obtenir le solde d'une adresse
  async getBalance(address: string): Promise<string> {
    const balance = await this.provider.getBalance(address);
    return ethers.formatEther(balance);
  }
}