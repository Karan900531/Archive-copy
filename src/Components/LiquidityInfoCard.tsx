import React, { useState } from "react";
import { erc20ABI, useChainId, useContractRead, useContractReads } from "wagmi";
import { pairABI } from "../utils/abis/pairABI";
import { factoryABI } from "../utils/abis/factoryABI";
import { FACTORY_ADDRESS } from "../utils/address";
import { formatUnits } from "ethers";
import { formatAddress, formatNumber } from "../utils/helpers";
import { zeroAddress } from "viem";

interface ILiquidityInfoCardProps {
  token0: string;
  token1: string;
}

const LiquidityInfoCard: React.FC<ILiquidityInfoCardProps> = ({ token0, token1 }) => {
  const chainId = useChainId();

  const { data: pair } = useContractRead({
    abi: factoryABI,
    address: FACTORY_ADDRESS[chainId],
    functionName: "getPair",
    args: [token0 as any, token1 as any],
  });

  // Use an object to store copied states for each address
  const [copied, setCopied] = useState<{ [key: string]: boolean }>({
    token0: false,
    token1: false,
    pair: false,
  });

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied((prev) => ({ ...prev, [key]: true }));
        setTimeout(() => setCopied((prev) => ({ ...prev, [key]: false })), 2000); // Reset after 2 seconds
      },
      (err) => {
        // Handle error
      }
    );
  };

  const {
    data: token0Address,
    isLoading: token0IsLoading,
    isError: token0Error,
  } = useContractRead({
    abi: pairABI,
    address: pair as any,
    functionName: "token0",
  });

  const {
    data: token1Address,
    isLoading: token1IsLoading,
    isError: token1Error,
  } = useContractRead({
    abi: pairABI,
    address: pair as any,
    functionName: "token1",
  });

  const { data: tokenData } = useContractReads({
    contracts: [
      {
        abi: erc20ABI,
        address: token0Address || (token0 as any),
        functionName: "symbol",
      },
      {
        abi: erc20ABI,
        address: token1Address || (token1 as any),
        functionName: "symbol",
      },
    ],
  });

  const { data } = useContractReads({
    contracts: [
      {
        abi: pairABI,
        address: pair as any,
        functionName: "getReserves",
      },
      {
        abi: erc20ABI,
        address: token0Address as any,
        functionName: "decimals",
      },
      {
        abi: erc20ABI,
        address: token1Address as any,
        functionName: "decimals",
      },
      {
        abi: pairABI,
        address: pair as any,
        functionName: "totalSupply",
      },
    ],
  });

  return (
    <div className="LiquidityInfoCard">
      <div className="d-flex flex-column gap-2">
        <h3 className="pt-2">
          {tokenData?.[0].result} / {tokenData?.[1].result}
        </h3>
        {/* Token 0 Details */}
        <div className="d-flex align-items-center justify-content-between">
          <span>Token</span>
          <b>{tokenData?.[0].result}</b>
        </div>
        <div className="d-flex align-items-center justify-content-between">
          <span>Address</span>
          <b>
            <i
              className={`fa-solid mx-2 ${copied.token0 ? "fa-check" : "fa-copy"}`}
              onClick={(e) => {
                e.stopPropagation(); // Prevent triggering the row click
                copyToClipboard(token0Address || "", "token0");
              }}
            ></i>
            {token0IsLoading
              ? ""
              : token0Error
              ? formatAddress(token0)
              : formatAddress(token0Address || "")}
          </b>
        </div>
        <div className="d-flex align-items-center justify-content-between">
          <span>Reserves</span>
          {pair === zeroAddress
            ? 0
            : formatNumber(
                Number(
                  formatUnits(
                    data?.[0]?.result?.[0].toString() || "0",
                    Number(data?.[1].result || 18)
                  )
                )
              )}
        </div>
        <hr />
        {/* Token 1 Details */}
        <div className="d-flex align-items-center justify-content-between">
          <span>Token</span>
          <b>{tokenData?.[1].result}</b>
        </div>
        <div className="d-flex align-items-center justify-content-between">
          <span>Address</span>
          <b>
            <i
              className={`fa-solid mx-2 ${copied.token1 ? "fa-check" : "fa-copy"}`}
              onClick={(e) => {
                e.stopPropagation(); // Prevent triggering the row click
                copyToClipboard(token1Address || "", "token1");
              }}
            ></i>
            {token1IsLoading
              ? ""
              : token1Error
              ? formatAddress(token1)
              : formatAddress(token1Address || "")}
          </b>
        </div>
        <div className="d-flex align-items-center justify-content-between">
          <span>Reserves</span>
          {pair === zeroAddress
            ? 0
            : formatNumber(
                Number(
                  formatUnits(
                    data?.[0]?.result?.[1].toString() || "0",
                    Number(data?.[2].result || 18)
                  )
                )
              )}
        </div>
        <hr />
        {/* Pair Address Details */}
        <div className="d-flex align-items-center justify-content-between">
          <span>Pair Address</span>
          <b>
            <i
              className={`fa-solid mx-2 ${copied.pair ? "fa-check" : "fa-copy"}`}
              onClick={(e) => {
                e.stopPropagation(); // Prevent triggering the row click
                copyToClipboard(pair || "", "pair");
              }}
            ></i>
            {formatAddress(pair || "")}
          </b>
        </div>
        <div className="d-flex align-items-center justify-content-between">
          <span>Pooled Supply</span>
          {pair === zeroAddress
            ? 0
            : formatNumber(Number(formatUnits(data?.[3]?.result || "0", 18)))}
        </div>
      </div>
    </div>
  );
};

export default LiquidityInfoCard;
