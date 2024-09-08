export interface INft {
  id: string;
  tokenId: string;
  createdAt: string;
  tokenUri: string | null;
}

export interface IStakingCollection {
  name: string;
  countOfNft: number;
  nftContract: string;
  stakingAddress: string;
  image: string;
  symbol: string;
}

export interface IToken {
  symbol: string;
  decimals: number;
  balance?: number;
  tokenAddress: string | null;
  chainId: number;
}

export interface IPool {
  token0: string;
  token1: string;
  pair: string;
}

export type WagmiAddress = `0x${string}`;

export interface IPairData {
  token0Symbol: string;
  token1Symbol: string;
  totalSupply: number;
  balance: number;
  token0: string;
  token1: string;
  pair: string;
  address: string;
}
