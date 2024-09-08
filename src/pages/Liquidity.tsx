import React, { useEffect, useMemo, useState } from "react";
import { ethers, parseEther, parseUnits } from "ethers";
import { useAccount, useBalance, useChainId } from "wagmi";
import routerABI from "../utils/abis/routerABI.json"; // Import ERC20 ABI
import erc20ABI from "../utils/abis/ERC20ABI.json"
import {
  ROUTER_ADDRESS,
  WRAPPED_TOKEN_ADDRESS,
  defaultNativeTokens,
  usdtTokenAddress,
} from "../utils/address";
import { IToken } from "../constants/types";
import { useDebounceValue } from "usehooks-ts";
import { formatUnits } from "viem";

const calcAmountWithSlippage = (amount: string, slippage: string) => {
  return Number(amount) - (Number(slippage) / 100) * Number(amount);
};

const Liquidity = () => {
  const [selectedToList, setSelectedToList] = useState<IToken | null>(null);
  const [selectedFromList, setSelectedFromList] = useState<IToken | null>(null);
  const { address } = useAccount();
  const { data } = useBalance({ address: address });
  const chainId = useChainId();
  const [fromInput, setFromInput] = useState("0.1");
  const [toInput, setToInput] = useState("1");
  const [slippage, setSlippage] = useState("0.5");
  const [debouncedValue] = useDebounceValue(fromInput, 500);

  const win = window as any;
  const provider = new ethers.BrowserProvider(win.ethereum);
  const signer = provider.getSigner();

  useEffect(() => {
    const defaultNativeToken = defaultNativeTokens.find((f) => f.chainId === chainId);
    const defaultToToken = usdtTokenAddress.find((f) => f.chainId === chainId);

    if (defaultNativeToken) {
      setSelectedFromList({
        decimals: defaultNativeToken.decimals,
        tokenAddress: defaultNativeToken.tokenAddress,
        symbol: defaultNativeToken.symbol,
        balance: 0,
        chainId: defaultNativeToken.chainId,
      });
    }

    if (defaultToToken) {
      setSelectedToList({
        tokenAddress: defaultToToken.tokenAddress,
        decimals: defaultToToken.decimals,
        symbol: defaultToToken.symbol,
        balance: 0,
        chainId: defaultToToken.chainId,
      });
    }
  }, [chainId]);

  useEffect(() => {
    if (!data) return;

    setSelectedFromList((f) => (f ? { ...f, balance: Number(data.formatted) } : null));
  }, [data]);

  useMemo(async () => {
    if (address && debouncedValue) {
      try {
        if (Number(debouncedValue) <= 0) return;
        if (!selectedFromList || !selectedToList) return;

        let fromToken = selectedFromList.tokenAddress;
        let toToken = selectedToList.tokenAddress;

        if (!selectedFromList.tokenAddress) {
          fromToken = WRAPPED_TOKEN_ADDRESS[chainId];
        }
        if (!selectedToList.tokenAddress) {
          toToken = WRAPPED_TOKEN_ADDRESS[chainId];
        }

        const contract = new ethers.Contract(
          ROUTER_ADDRESS[chainId as keyof typeof ROUTER_ADDRESS],
          routerABI,
          provider
        );

        const amountsOut = await contract.getAmountsOut(
          parseUnits(debouncedValue, selectedFromList.decimals),
          [fromToken as string, toToken as string] // Ensuring these are strings
        );

        const tempBalance = formatUnits(amountsOut[1], selectedToList.decimals);
        setToInput(tempBalance);
      } catch (error) {
        console.log(error);
        setToInput("0");
      }
    }
  }, [debouncedValue, address, chainId]);

  const handleApprove = async () => {
    if (!selectedToList) return;

    const amountToApprove = parseUnits(toInput, selectedToList.decimals);

    try {
      const erc20Contract = new ethers.Contract(
        selectedToList?.tokenAddress as any,
        erc20ABI,
        signer as any
      );

      const tx = await erc20Contract.approve(
        ROUTER_ADDRESS[chainId as keyof typeof ROUTER_ADDRESS],
        amountToApprove
      );

      await tx.wait();
      console.log("Approval successful");
    } catch (error) {
      console.log(error);
    }
  };

  const handleAddLiquidity = async () => {
    if (!selectedFromList || !selectedToList) return;

    const amountA = parseUnits(fromInput, Number(selectedFromList.decimals));
    const amountAMin = parseUnits(
      calcAmountWithSlippage(fromInput, slippage).toString(),
      Number(selectedToList.decimals)
    );
    const amountB = parseUnits(toInput, Number(selectedToList.decimals));
    const amountBMin = parseUnits(
      calcAmountWithSlippage(toInput, slippage).toString(),
      Number(selectedToList.decimals)
    );

    try {
      const signer = await provider.getSigner(address);
      const contract = new ethers.Contract(
        ROUTER_ADDRESS[chainId as keyof typeof ROUTER_ADDRESS],
        routerABI,
        signer
      );

      const tx = await contract.addLiquidityETH(
        selectedToList.tokenAddress as string, // Ensuring this is a string
        amountB,
        amountBMin,
        amountAMin,
        address,
        BigInt(Date.now() + 1000),
        { value: amountA }
      );

      await tx.wait();
      console.log("Liquidity added successfully");
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div>
      <button onClick={handleApprove}>Approve</button>
      <button onClick={handleAddLiquidity}>Add Liquidity</button>
    </div>
  );
};

export default Liquidity;
