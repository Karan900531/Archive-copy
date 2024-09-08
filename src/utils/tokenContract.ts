import { tokenAddress ,RPC_URL} from "./address";
import { ethers, formatEther, formatUnits } from "ethers";

import ERC20Abi from "../utils/abis/ERC20ABI.json";
import { erc20ABI } from "wagmi";

const getSigner = async (address: string) => {
  const win = window as any;
  const provider = new ethers.BrowserProvider(win.ethereum);
  const signer = await provider.getSigner(address);
  return signer;
};


export const getUserBalanceing = async (address: string, chainId: number) => {
  // Get the provider
  const provider = new ethers.JsonRpcProvider(RPC_URL[chainId as keyof typeof RPC_URL]);

  // Get the balance as a BigNumber
  const balanceBigNumber = await provider.getBalance(address);

  // Convert the balance to Ether
  const balanceInEther = formatEther(balanceBigNumber);

  // Return the balance as a number
  return parseFloat(balanceInEther);
};

export const getUserBalance = async (address: string, chainId: number) => {
  const signer = await getSigner(address);

  const tokenContract = new ethers.Contract(
    tokenAddress[chainId as keyof typeof tokenAddress],
    ERC20Abi,
    signer
  );

  // Get the balance as a BigNumber
  const balanceBigNumber = await tokenContract.balanceOf(address);

  // Get the token decimals
  const decimals = await tokenContract.decimals();

  // Convert 100000000 to a BigInt

  // Calculate the balance with the correct decimal places

  // Perform the division
  const balance = formatUnits(balanceBigNumber, decimals);

  return Number(balance);
};

export const getTokenInfo = async (address: string, tokenAddress: string) => {
  const signer = await getSigner(address);

  const tokenContract = new ethers.Contract(tokenAddress, erc20ABI, signer);

  const balance = await tokenContract.balanceOf(address);
  const symbol = await tokenContract.symbol();
  const decimals = await tokenContract.decimals();

  return {
    symbol,
    decimals: decimals.toString(),
    balance: Number(formatUnits(balance.toString(), decimals)),
    tokenAddress,
  };
};


export const getBalance = async (address: string, chainId: number) => {
  const signer = await getSigner(address);
  const contract = new ethers.Contract(
    tokenAddress[chainId as keyof typeof tokenAddress],
    ERC20Abi,
    signer
  );

  const reward = await contract.getReward(address);
  return Number(formatEther(reward));
};


export const getIsValidToken = async (address: string, tokenAddress: string) => {
  const signer = await getSigner(address);

  const tokenContract = new ethers.Contract(tokenAddress, erc20ABI, signer);

  try {
    await tokenContract.totalSupply();
    return true;
  } catch (error) {
    return false;
  }
};
