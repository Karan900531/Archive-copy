import React, { useEffect, useMemo, useState } from "react";
import {
  erc20ABI,
  useAccount,
  useChainId,
  useContractRead,
  useContractWrite,
  useWaitForTransaction,
} from "wagmi";
import { routerABI } from "../utils/abis/routerABI";
import { ROUTER_ADDRESS, WRAPPED_TOKEN_ADDRESS } from "../utils/address";
import { MaxUint256, formatEther, formatUnits, parseUnits } from "ethers";
import { useTransactionStore } from "../store/transactionStore";
import { calcAmountWithSlippage, calcAmountWithSlippageRaw } from "../utils/liquidity";

interface IRemoveLiquidityProps {
  pairInfo: {
    pairAddress: string;
    liquidity: number;
    token0: {
      address: string;
      share: number;
      decimals: number;
      shareBalanceRaw: bigint;
    };
    token1: {
      address: string;
      share: number;
      decimals: number;
      shareBalanceRaw: bigint;
    };
  };
  handleClose: () => void;
  slippage: string;
}

const RemoveLiquidity: React.FC<IRemoveLiquidityProps> = ({ pairInfo, handleClose, slippage }) => {
  const [range, setRange] = useState("0");
  const chainId = useChainId();
  const { address } = useAccount();
  const setTransactionStatus = useTransactionStore((store) => store.setTransactionStatus);

  const { data: allowance, refetch: refetch } = useContractRead({
    abi: erc20ABI,
    address: pairInfo.pairAddress as any,
    functionName: "allowance",
    args: [address as any, ROUTER_ADDRESS[chainId]],
  });
  const { data: balance } = useContractRead({
    abi: erc20ABI,
    address: pairInfo.pairAddress as any,
    functionName: "balanceOf",
    args: [address as any],
  });

  const {
    data: approveTx,
    write: approve,
    isLoading: approveLoading,
    error: approveError,
  } = useContractWrite({
    abi: erc20ABI,
    address: pairInfo.pairAddress as any,
    functionName: "approve",
  });
  const { isSuccess: approveSuccess } = useWaitForTransaction({ hash: approveTx?.hash });

  const {
    write: removeLiquidityETH,
    data: removeLiquidityETHTx,
    error: removeLiquidityETHError,
    isLoading: removeLiquidityETHLoading,
  } = useContractWrite({
    abi: routerABI,
    address: ROUTER_ADDRESS[chainId],
    functionName: "removeLiquidityETH",
  });
  const { isSuccess: removeLiquidityETHSuccess } = useWaitForTransaction({
    hash: removeLiquidityETHTx?.hash,
  });

  const {
    write: removeLiquidity,
    data: removeLiquidityTx,
    error: removeLiquidityError,
    isLoading: removeLiquidityLoading,
  } = useContractWrite({
    abi: routerABI,
    address: ROUTER_ADDRESS[chainId],
    functionName: "removeLiquidity",
  });
  const { isSuccess: removeLiquiditySuccess } = useWaitForTransaction({
    hash: removeLiquidityTx?.hash,
  });

  useEffect(() => {
    if (approveSuccess) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Approve Token",
        message: "Transaction completed successfully",
      });

      setTimeout(() => {
        refetch();
      }, 2000);
    }
  }, [approveSuccess]);

  useEffect(() => {
    if (approveError) {
      setTransactionStatus({
        status: "ERROR",
        title: "Approve Token",
        message: "Something went wrong",
      });
    }
  }, [approveError]);

  useEffect(() => {
    if (removeLiquidityError) {
      setTransactionStatus({
        status: "ERROR",
        title: "Remove Liquidity",
        message: "Something went wrong",
      });
    }
  }, [removeLiquidityError]);

  useEffect(() => {
    if (removeLiquidityETHError) {
      setTransactionStatus({
        status: "ERROR",
        title: "Remove Liquidity",
        message: "Something went wrong",
      });
    }
  }, [removeLiquidityETHError]);

  useEffect(() => {
    if (removeLiquiditySuccess) {
      setTransactionStatus({
        status: "ERROR",
        title: "Remove Liquidity",
        message: "Transaction completed successfully",
      });
    }
  }, [removeLiquiditySuccess]);

  useEffect(() => {
    if (removeLiquidityETHSuccess) {
      setTransactionStatus({
        status: "ERROR",
        title: "Remove Liquidity",
        message: "Transaction completed successfully",
      });
    }
  }, [removeLiquidityETHSuccess]);

  const isApproved = useMemo(() => {
    if (!allowance || !balance) return false;

    const tempAllowance = Number(formatEther(allowance));
    const formattedBalance = Number(formatEther(balance));
    const tempBalance = (Number(range) / 100) * formattedBalance;
    if (tempAllowance >= tempBalance) return true;

    return false;
  }, [allowance, balance]);

  const currentTokenShare = useMemo(() => {
    const liquidityBalance = balance || BigInt(0);
    const rangeBigInt = BigInt(range || 0);
    const token0ShareBigInt = BigInt(pairInfo.token0.shareBalanceRaw);
    const token1ShareBigInt = BigInt(pairInfo.token1.shareBalanceRaw);

    return {
      token0: (rangeBigInt * token0ShareBigInt) / BigInt(100),
      token1: (rangeBigInt * token1ShareBigInt) / BigInt(100),
      liquidityBalance: (rangeBigInt * liquidityBalance) / BigInt(100),
    };
  }, [range, pairInfo, balance]);

  console.log(balance?.toString());
  console.log(currentTokenShare);
  console.log(pairInfo);

  return (
    <div className="pt-4">
      <div className="d-flex align-items-center gap-3 mb-3">
        <div onClick={handleClose}>
          <i className="fa fa-angle-left"></i>
        </div>
        <h2>Remove Liquidity</h2>
      </div>
      <div className="d-flex flex-column gap3 mb-4">
        <div className="d-flex justify-content-between">
          <p>Remove</p>
          <b>{range}%</b>
        </div>
        {/* <div>
          <p> {currentTokenShare.token0.toString()}</p>
          <p> {currentTokenShare.token1.toString()}</p>
        </div> */}
        <input
          className="w-100"
          type="range"
          name=""
          id=""
          value={range}
          min={0}
          max={100}
          onChange={(e) => setRange(e.target.value)}
        />
      </div>

      <div>
        {!isApproved ? (
          <button
            className="btn-primary w-100"
            onClick={() => {
              setTransactionStatus({
                status: "PENDING",
                title: "Approve Token",
                message: "Approving your token",
              });
              approve({ args: [ROUTER_ADDRESS[chainId], MaxUint256] });
            }}
            disabled={approveLoading}
          >
            Approve
          </button>
        ) : pairInfo.token0.address.toLowerCase() ===
            WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase() ||
          pairInfo.token1.address.toLowerCase() === WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase() ? (
          <button
            className="btn-primary w-100"
            onClick={() => {
              let token = "";
              let liquidity = (Number(range) / 100) * pairInfo.liquidity;
              let tokenAmount = 0;
              let tokenDecimal = 18;
              let tokenAmountMin = BigInt(0);
              let ethAmount = 0;
              let ethAmountMin = BigInt(0);

              if (
                pairInfo.token0.address.toLowerCase() ===
                WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase()
              ) {
                token = pairInfo.token1.address;
                tokenAmount = (Number(range) / 100) * pairInfo.token1.share;
                tokenDecimal = pairInfo.token1.decimals;
                ethAmount = (Number(range) / 100) * pairInfo.token0.share;
              } else {
                token = pairInfo.token0.address;
                tokenAmount = (Number(range) / 100) * pairInfo.token0.share;
                tokenDecimal = pairInfo.token0.decimals;
                ethAmount = (Number(range) / 100) * pairInfo.token1.share;
              }

              tokenAmountMin = parseUnits(
                calcAmountWithSlippage(tokenAmount.toString(), slippage).toString(),
                Number(tokenDecimal)
              );
              ethAmountMin = parseUnits(
                calcAmountWithSlippage(ethAmount.toString(), slippage).toString(),
                Number(18)
              );
              const parsedLiquidity = parseUnits(liquidity.toString(), Number(18));

              setTransactionStatus({
                status: "PENDING",
                title: "Remove Liquidity",
                message: "Please wait your transaction is on process",
              });

              removeLiquidityETH({
                args: [
                  token as any,
                  parsedLiquidity,
                  (currentTokenShare.token0 * BigInt(50)) / BigInt(1000),
                  (currentTokenShare.token1 * BigInt(50)) / BigInt(1000),
                  address as any,
                  BigInt(Date.now() + 1000),
                ],
              });
            }}
            disabled={removeLiquidityETHLoading}
          >
            Remove
          </button>
        ) : (
          <button
            className="btn-primary w-100"
            onClick={() => {
              const liquidity = pairInfo.liquidity;
              const parsedLiquidity = parseUnits(liquidity.toString(), Number(18));
              // const tokenAMin = parseUnits(
              //   calcAmountWithSlippage(tokenA.toString(), slippage).toString(),
              //   Number(pairInfo.token0.decimals)
              // );
              const tokenA = formatUnits(currentTokenShare.token0, pairInfo.token0.decimals);
              const tokenB = formatUnits(currentTokenShare.token1, pairInfo.token1.decimals);

              const tokenAMin = calcAmountWithSlippage(tokenA.toString(), slippage);
              const tokenBMin = calcAmountWithSlippage(tokenB.toString(), slippage);

              console.log(tokenA);
              console.log(tokenAMin);
              console.log(tokenB);
              console.log(tokenBMin);
              // const tokenBMin = parseUnits(
              //   calcAmountWithSlippage(tokenB.toString(), slippage).toString(),
              //   Number(pairInfo.token1.decimals)
              // );

              setTransactionStatus({
                status: "PENDING",
                title: "Remove Liquidity",
                message: "Please wait your transaction is on process",
              });
              removeLiquidity({
                args: [
                  pairInfo.token0.address as any,
                  pairInfo.token1.address as any,
                  balance || BigInt(0),
                  parseUnits(tokenAMin.toString(), pairInfo.token0.decimals),
                  parseUnits(tokenBMin.toString(), pairInfo.token1.decimals),
                  address as any,
                  BigInt(Date.now() + 1000),
                ],
              });
            }}
            disabled={removeLiquidityLoading}
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
};

export default RemoveLiquidity;
