import { erc20ABI, readContracts } from "wagmi";
import factoryABI from "./abis/factoryABI.json";
import { FACTORY_ADDRESS, WRAPPED_TOKEN_ADDRESS } from "./address";
import { zeroAddress } from "viem";
import { pairABI } from "./abis/pairABI";
import { formatEther, formatUnits, parseEther } from "ethers";
import { IToken, WagmiAddress } from "../constants/types";
import { routerABI } from "./abis/routerABI";

export async function calculateTokenPrice(chainId, token0Address: IToken, token1Address: IToken) {
  const tokenA = token0Address.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId];
  const tokenB = token1Address.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId];
  const factoryData = await readContracts({
    contracts: [
      {
        abi: factoryABI as any,
        address: FACTORY_ADDRESS[chainId],
        functionName: "getPair",
        args: [tokenA, tokenB],
      },
    ],
  });

  if (!factoryData["0"].result) return;

  if (factoryData["0"].result === zeroAddress as any) return { pairExist: false };

  const pairData = await readContracts({
    contracts: [{ abi: pairABI, address: factoryData["0"].result as any, functionName: "getReserves" }],
  });

  if (!pairData[0].result) return { pairExist: false };

  const [reserve0, reserve1] = pairData[0].result;

  let token0: IToken;
  let token1: IToken;
  let price0 = 0;
  let price1 = 0;

  if (BigInt(tokenA) < BigInt(tokenB)) {
    token0 = token0Address;
    token1 = token1Address;

    const formattedReserve0 = formatUnits(reserve0, Number(token0.decimals));
    const formattedReserve1 = formatUnits(reserve1, Number(token1.decimals));
    price0 = Number(formattedReserve1) / Number(formattedReserve0);
    price1 = Number(formattedReserve0) / Number(formattedReserve1);
  } else {
    token0 = token1Address;
    token1 = token0Address;

    const formattedReserve0 = formatUnits(reserve0, Number(token0.decimals));
    const formattedReserve1 = formatUnits(reserve1, Number(token1.decimals));
    price1 = Number(formattedReserve1) / Number(formattedReserve0);
    price0 = Number(formattedReserve0) / Number(formattedReserve1);
  }

  return {
    pairExist: true,
    pairInfo: {
      pairAddress: factoryData["0"].result,
      tokenA: token0.tokenAddress,
      tokenB: token1.tokenAddress,
    },
    token0: {
      ...token0,
      perTokenPrice: price1,
      tokenAddress:
        token0.tokenAddress === WRAPPED_TOKEN_ADDRESS[chainId] ? "" : token0.tokenAddress,
    },
    token1: {
      ...token1,
      perTokenPrice: price0,
      tokenAddress:
        token1.tokenAddress === WRAPPED_TOKEN_ADDRESS[chainId] ? "" : token1.tokenAddress,
    },
  };
}

export const getTokenBalance = async (address, userAddress) => {
  const data = await readContracts({
    contracts: [
      { abi: erc20ABI, address: address, functionName: "balanceOf", args: [userAddress] },
      { abi: erc20ABI, address: address, functionName: "decimals" },
    ],
  });

  if (!data["0"].result) return 0;

  return Number(formatUnits(data["0"].result, Number(data["1"].result)));
};

export const calcAmountWithSlippage = (amount: string, slippage: string) => {
  return Number(amount) - (Number(slippage) / 100) * Number(amount);
};

export const calcAmountWithSlippageRaw = (amount: bigint, slippage: string) => {
  return (amount * BigInt(Number(slippage) * 100)) / BigInt(10000);
};

export const getLiquiditySharesInfo = async (
  pairAddress,
  userAddress,
  tokenAContractAddress,
  tokenBContractAddress
) => {
  const data = await readContracts({
    contracts: [
      {
        abi: pairABI,
        address: pairAddress,
        functionName: "balanceOf",
        args: [userAddress],
      },
      {
        abi: pairABI,
        address: pairAddress,
        functionName: "totalSupply",
      },
      {
        abi: erc20ABI,
        address: tokenAContractAddress,
        functionName: "balanceOf",
        args: [pairAddress],
      },
      {
        abi: erc20ABI,
        address: tokenBContractAddress,
        functionName: "balanceOf",
        args: [pairAddress],
      },
      {
        abi: erc20ABI,
        address: tokenAContractAddress,
        functionName: "decimals",
      },
      {
        abi: erc20ABI,
        address: tokenBContractAddress,
        functionName: "decimals",
      },
    ],
  });

  const liquidityTokenBalance = Number(formatEther(data["0"].result as any));
  const totalSupply = Number(formatEther(data["1"].result as any));
  const tokenBalanceA = Number(
    formatUnits(data["2"].result as any, Number(data["4"]?.result || 18))
  );
  const tokenBalanceB = Number(
    formatUnits(data["3"].result as any, Number(data["5"]?.result || 18))
  );

  // Calculate share of TokenA and TokenB
  const shareTokenA = (tokenBalanceA * totalSupply) / liquidityTokenBalance;
  const shareTokenB = (tokenBalanceB * totalSupply) / liquidityTokenBalance;

  console.log("Share of TokenA:", shareTokenA);
  console.log("Share of TokenB:", shareTokenB);
  return {
    token0: {
      address: tokenAContractAddress,
      share: isFinite(shareTokenA) ? shareTokenA : 0,
      decimals: Number(data["4"]?.result || 18),
      shareBalanceRaw: data["2"].result as bigint,
    },
    token1: {
      address: tokenBContractAddress,
      share: isFinite(shareTokenB) ? shareTokenB : 0,
      decimals: Number(data["4"]?.result || 18),
      shareBalanceRaw: data["3"].result as bigint,
    },
    liquidity: liquidityTokenBalance,
  };
};

export const getTotalLiquidity = async (
  chainId: number,
  token0Address: IToken,
  token1Address: IToken
) => {
  let token0 = "";
  let token1 = "";
  if (token0Address.tokenAddress) {
    token0 = token0Address.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId];
  }
  if (token1Address.tokenAddress) {
    token1 = token1Address.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId];
  }

  const factoryData = await readContracts({
    contracts: [
      {
        abi: factoryABI as any,
        address: FACTORY_ADDRESS[chainId],
        functionName: "getPair",
        args: [token0 as any, token1 as any],
        chainId,
      },
    ],
  });

  if (!factoryData["0"].result) return;

  if (factoryData["0"].result === zeroAddress as any) return { totalSupply: 0 };

  const pairData = await readContracts({
    contracts: [
      {
        abi: erc20ABI,
        address: factoryData["0"].result as any,
        functionName: "totalSupply",
      },
    ],
  });

  return {
    totalSupply: pairData[0].result ? Number(formatEther(pairData[0].result)) : 0,
  };
};

export const getTokenInfo = async (tokenAddress: string, address?: string) => {
  try {
    const data = await readContracts({
      contracts: [
        {
          abi: erc20ABI,
          address: tokenAddress as any,
          functionName: "symbol",
        },
        {
          abi: erc20ABI,
          address: tokenAddress as any,
          functionName: "decimals",
        },
      ],
    });

    if (data["0"].error || data["1"].error) return;

    return {
      symbol: data["0"].result,
      decimals: data["1"].result,
      tokenAddress,
      balance: address ? await getTokenBalance(tokenAddress, address) : 0,
    };
  } catch (error) {
    return;
  }
};

export const getPairInfo = async (
  token0: string,
  token1: string,
  pair: string,
  address = zeroAddress
) => {
  const data = await readContracts({
    contracts: [
      {
        abi: erc20ABI,
        address: token0 as WagmiAddress,
        functionName: "symbol",
      },
      {
        abi: erc20ABI,
        address: token1 as WagmiAddress,
        functionName: "symbol",
      },
      {
        abi: erc20ABI,
        address: pair as WagmiAddress,
        functionName: "totalSupply",
      },
      {
        abi: erc20ABI,
        address: pair as WagmiAddress,
        functionName: "balanceOf",
        args: [address as WagmiAddress],
      },
    ],
  });

  return {
    token0Symbol: data["0"].result as string,
    token1Symbol: data["1"].result as string,
    totalSupply: data["2"].error ? 0 : Number(formatEther(data["2"].result)),
    balance: data["3"].error ? 0 : Number(formatEther(data["3"].result)),
    address,
  };
};

export const getAllPairs = async (
  chainId: number,
  totalSize: number,
  currentPage = 1,
  size = 12
) => {
  let start = totalSize - (currentPage - 1) * size - 1;
  let end = start - size;

  if (start < 0) start = 0;
  if (end < 0) end = -1;

  const pager: number[] = [];

  // if (chainId === 3124 || chainId === 8808) {
  //   Array.from({ length: totalSize }).map((_, i) => pager.push(i));
  // } else {
  //   for (let i = start; i > end; i--) {
  //     pager.push(i);
  //   }
  // }

  for (let i = start; i > end; i--) {
    pager.push(i);
  }

  console.log(pager);

  const pairAddresses = await Promise.all(
    pager.reverse().map(async (i) => {
      const pair = await readContracts({
        contracts: [
          {
            abi: factoryABI as any,
            address: FACTORY_ADDRESS[chainId],
            functionName: "allPairs",
            args: [BigInt(i)],
          },
        ],
      });

      if (pair[0].error) return zeroAddress;

      return pair[0].result;
    })
  );

  const pairsInfo = await Promise.all(
    pairAddresses.map(async (pair) => {
      const pairData = await readContracts({
        contracts: [
          {
            abi: pairABI,
            address: pair as any,
            functionName: "token0",
          },
          {
            abi: pairABI,
            address: pair,
            functionName: "token1",
          },
        ],
      });

      if (pairData["0"].error || pairData["1"].error) return;

      return {
        token0: pairData["0"].result,
        token1: pairData["1"].result,
        pair,
      };
    })
  );

  return pairsInfo.filter((f) => f) as {
    token0: `0x${string}`;
    token1: `0x${string}`;
    pair: `0x${string}`;
  }[];
};
