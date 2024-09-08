import React, { useCallback, useEffect, useMemo, useState } from "react";
import TokenInput from "./TokenInput";
import { IToken } from "../constants/types";
import SelectTokenModal from "./Modal/SelectTokenModal";
import Chart from "./ChartLp";
import Transaction from "./TransactionNative";
import TransactionNormal from "./TransactionNormal";

import {
  ROUTER_ADDRESS,
  WRAPPED_TOKEN_ADDRESS,
  defaultNativeTokens,
  usdtTokenAddress,
} from "../utils/address";
import {
  erc20ABI,
  useAccount,
  useBalance,
  useChainId,
  useContractRead,
  useContractWrite,
  useWaitForTransaction,
} from "wagmi";
import {
  calcAmountWithSlippage,
  calculateTokenPrice,
  getLiquiditySharesInfo,
  getTokenBalance,
  getTokenInfo,
} from "../utils/liquidity";
import { MaxUint256, formatUnits, parseUnits } from "ethers";
import { useTransactionStore } from "../store/transactionStore";
import { routerABI } from "../utils/abis/routerABI";
import RemoveLiquidity from "./RemoveLiquidity";
import { useSearchParams } from "react-router-dom";
import { useUserStore } from "../store/userStore";
import LiquidityInfoCard from "./LiquidityInfoCardPage";

interface ITokenInfo extends IToken {
  perTokenPrice: number;
}const EnableLiquidity = () => {
  const [fromChainModal, setFromChainModal] = useState(false);
  const [toChainModal, setToChainModal] = useState(false);
  const [PickPercentage, setPickPercentage] = useState("0% Pick");
  const [tierdrop, setTierOpen] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [selectedToList, setSelectedToList] = useState<IToken | null>(null);
  const [selectedFromList, setSelectedFromList] = useState<IToken | null>(null);
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const chainId = useChainId();
  const { address } = useAccount();
  const [token0Info, setToken0Info] = useState<ITokenInfo | null>(null);
  const [token1Info, setToken1Info] = useState<ITokenInfo | null>(null);
  const { data } = useBalance({ address });
  const [poolFound, setPoolFound] = useState(false);
  const [enableRemoveLiquidity, setEnableRemoveLiquidity] = useState(false);
  const setTransactionStatus = useTransactionStore((store) => store.setTransactionStatus);
  const [slippage, setSlippage] = useState("0.5");
  const balance = useUserStore((store) => store.balance);
  const isFetched = useUserStore((store) => store.isFetched);
  const [pairInfo, setPairInfo] = useState<{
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
  }>();

  const [searchParams] = useSearchParams();
  const token0 = searchParams.get("token0");
  const token1 = searchParams.get("token1");

  const handleGetDefaultChain = useCallback(async () => {
    if (!isFetched) return;

    const defaultNativeToken = defaultNativeTokens.find((f) => f.chainId === chainId);
    const defaultToToken = usdtTokenAddress.find((f) => f.chainId === chainId);

    if (!token0 && !token1) {
      if (defaultNativeToken) {
        setSelectedFromList({
          decimals: defaultNativeToken.decimals,
          tokenAddress: "",
          symbol: defaultNativeToken.symbol,
          balance: balance,
          chainId: defaultNativeToken.chainId,
        });
      }

      if (defaultToToken) {
        setSelectedToList({
          tokenAddress: defaultToToken.tokenAddress,
          decimals: defaultToToken.decimals,
          symbol: defaultToToken.symbol,
          balance: await getTokenBalance(defaultToToken.tokenAddress, address),
          chainId: defaultToToken.chainId,
        });
      }
    }

    if (token0) {
      const token0Data = await getTokenInfo(token0, address);

      let userBalance = token0Data?.balance || 0;
      let tokenAddress = token0Data?.tokenAddress || null;

      if (token0.toLowerCase() === WRAPPED_TOKEN_ADDRESS[chainId]?.toLowerCase()) {
        userBalance = balance;
        tokenAddress = null;
      }

      if (token0Data) {
        setSelectedFromList({
          ...token0Data,
          chainId,
          balance: userBalance,
          tokenAddress,
        });
      }
    }

    if (token1) {
      const token1Data = await getTokenInfo(token1, address);

      let userBalance = token1Data?.balance || 0;
      let tokenAddress = token1Data?.tokenAddress || null;

      if (token1.toLowerCase() === WRAPPED_TOKEN_ADDRESS[chainId]?.toLowerCase()) {
        userBalance = balance;
        tokenAddress = null;
      }

      if (token1Data) {
        setSelectedToList({
          ...token1Data,
          chainId,
          balance: userBalance,
          tokenAddress,
        });
      }
    }
  }, [chainId, token0, token1, address, isFetched, balance]);

  useEffect(() => {
    handleGetDefaultChain();
  }, [handleGetDefaultChain]);

  const handleGetTokenPrice = useCallback(async () => {
    if (!selectedFromList || !selectedToList) return;

    let token0 = { ...selectedFromList };
    let token1 = { ...selectedToList };

    if (!selectedFromList.tokenAddress)
      token0["tokenAddress"] = WRAPPED_TOKEN_ADDRESS[chainId];
    if (!selectedToList.tokenAddress)
      token1["tokenAddress"] = WRAPPED_TOKEN_ADDRESS[chainId];

    const data = await calculateTokenPrice(chainId, token0, token1);
    console.log(data);

    setPoolFound(Boolean(data?.pairExist));

    if (!Boolean(data?.pairExist)) {
      setToken0Info(null);
      setToken1Info(null);
      setPairInfo(undefined);
    } else {
      handleGetPairInfo(data?.pairInfo);
      setToken0Info(data?.token0 as any);
      setToken1Info(data?.token1 as any);
    }
  }, [selectedFromList, selectedToList]);

  const handleGetPairInfo = async (info) => {
    if (!info) return;

    const shareInfo = await getLiquiditySharesInfo(
      info.pairAddress,
      address,
      info.tokenA,
      info.tokenB
    );
    setPairInfo({ ...shareInfo, pairAddress: info.pairAddress });
  };

  useEffect(() => {
    handleGetTokenPrice();
  }, [handleGetTokenPrice]);

  const buttonClass = isActive
    ? "rotate-btn rotate-icon btn rotate col-lg-4"
    : "btn rotate col-lg-4";

  const { data: allowanceData0, refetch: refetchAllowance0 } = useContractRead({
    abi: erc20ABI,
    address: selectedFromList?.tokenAddress as any,
    functionName: "allowance",
    args: [address as any, ROUTER_ADDRESS[chainId]],
  });
  const { data: allowanceData1, refetch: refetchAllowance1 } = useContractRead({
    abi: erc20ABI,
    address: selectedToList?.tokenAddress as any,
    functionName: "allowance",
    args: [address as any, ROUTER_ADDRESS[chainId]],
  });

  const {
    data: approve0Tx,
    write: approve0,
    isLoading: approve0Loading,
    error: approve0Error,
  } = useContractWrite({
    abi: erc20ABI,
    address: selectedFromList?.tokenAddress as any,
    functionName: "approve",
  });
  const { isSuccess: approve0Success } = useWaitForTransaction({
    hash: approve0Tx?.hash,
  });

  const {
    data: approve1Tx,
    write: approve1,
    isLoading: approve1Loading,
    error: approve1Error,
  } = useContractWrite({
    abi: erc20ABI,
    address: selectedToList?.tokenAddress as any,
    functionName: "approve",
  });
  const { isSuccess: approve1Success } = useWaitForTransaction({
    hash: approve1Tx?.hash,
  });

  const {
    data: addLiquidityETHTx,
    write: addLiquidityETH,
    isError: addLiquidityETHError,
  } = useContractWrite({
    abi: routerABI,
    address: ROUTER_ADDRESS[chainId],
    functionName: "addLiquidityETH",
    value: BigInt(0),
  });
  const { isSuccess: addLiquidityETHSuccess } = useWaitForTransaction({
    hash: addLiquidityETHTx?.hash,
  });

  const {
    data: addLiquidityTx,
    write: addLiquidity,
    error: addLiquidityError,
    isLoading: addLiquidityLoading,
  } = useContractWrite({
    abi: routerABI,
    address: ROUTER_ADDRESS[chainId],
    functionName: "addLiquidity",
  });
  const { isSuccess: addLiquiditySuccess } = useWaitForTransaction({
    hash: addLiquidityTx?.hash,
  });

  useEffect(() => {
    if (approve1Success) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Approve Token",
        message: "Transaction completed successfully",
      });

      setTimeout(() => {
        refetchAllowance1();
      }, 2000);
    }
  }, [approve1Success]);

  useEffect(() => {
    if (addLiquidityETHSuccess) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Add Liquidity",
        message: "Transaction completed successfully",
      });

      setTimeout(() => {
        refetchAllowance1();
      }, 2000);
    }
  }, [addLiquidityETHSuccess]);

  useEffect(() => {
    if (approve0Success) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Approve Token",
        message: "Transaction completed successfully",
      });

      setTimeout(() => {
        refetchAllowance0();
      }, 2000);
    }
  }, [approve0Success]);

  useEffect(() => {
    if (approve1Error) {
      setTransactionStatus({
        status: "ERROR",
        title: "Approve Token",
        message: approve1Error as any,
      });
    }
  }, [approve1Error]);

  useEffect(() => {
    if (addLiquidityETHError) {
      console.log(ROUTER_ADDRESS[chainId]);

      setTransactionStatus({
        status: "ERROR",
        title: "Add Liquidity",
        message: addLiquidityETHError as any,
      });
    }
  }, [addLiquidityETHError]);

  useEffect(() => {
    if (approve0Error) {
      setTransactionStatus({
        status: "ERROR",
        title: "Approve Token",
        message: "Something went wrong",
      });
    }
  }, [approve0Error]);

  useEffect(() => {
    if (addLiquidityError) {
      console.log(addLiquidityError);
      setTransactionStatus({
        status: "ERROR",
        title: "Add Liquidity",
        message: addLiquidityError as any,
      });
    }
  }, [addLiquidityError]);

  useEffect(() => {
    if (addLiquiditySuccess) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Add Liquidity",
        message: "Transaction completed successfully",
      });
    }
  }, [addLiquiditySuccess]);

  const token0Approved = useMemo(() => {
    if (!selectedFromList) return "NOT_APPROVED";

    if (selectedFromList.tokenAddress !== "" && allowanceData0 !== undefined) {
      const allowance = formatUnits(
        allowanceData0,
        Number(selectedFromList.decimals)
      );
      if (!fromInput) return "EMPTY_INPUT";
      if (Number(fromInput) > Number(selectedFromList.balance))
        return "INSUFFICIENT_FUND";
      if (Number(fromInput) >= Number(allowance)) return "NOT_APPROVED";
      return "APPROVED";
    }

    if (!fromInput) return "EMPTY_INPUT";
    if (Number(fromInput) > Number(selectedFromList.balance))
      return "INSUFFICIENT_FUND";

    return "APPROVED";
  }, [allowanceData0, selectedFromList, fromInput]);

  const token1Approved = useMemo(() => {
    if (!selectedToList) return "NOT_APPROVED";

    if (selectedToList.tokenAddress !== "" && allowanceData1 !== undefined) {
      const allowance = formatUnits(
        allowanceData1,
        Number(selectedToList.decimals)
      );
      if (!toInput) return "INSUFFICIENT_FUND";
      if (Number(toInput) > Number(selectedToList.balance))
        return "INSUFFICIENT_FUND";
      else if (Number(toInput) >= Number(allowance)) return "NOT_APPROVED";
      return "APPROVED";
    }

    if (!toInput) return "INSUFFICIENT_FUND";
    else if (Number(toInput) > Number(selectedToList.balance))
      return "INSUFFICIENT_FUND";

    return "APPROVED";
  }, [allowanceData1, selectedToList, toInput]);

  return (
    <div className="">
        {selectedFromList && selectedToList && (
        <LiquidityInfoCard
          token0={
            selectedFromList?.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId]
          }
          token1={
            selectedToList?.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId]
          }
        />
      )}
      <div className="final-lp-grid">
      <div
        className="pool_list_section "
        style={{
          display: "block",
          // maxWidth: 560,
          width: "100%",
          margin: "0 auto",
        }}
      >
        <div>
          <div className="px-3 pt-3 pb-3">
            <div className="d-flex justify-content-between mb-4">
              <label className="choose_pool">
                {selectedFromList?.symbol} / {selectedToList?.symbol}
              </label>

              {/* <label className="swap_label">
          <i className="fa fa-exchange" aria-hidden="true"></i>
          Swap
        </label> */}
            </div>

            <div className="row">
              <button
                className="select_drop col-lg-4"
                onClick={() => {
                  setFromChainModal(true);
                }}
              >
                {/* <img src={currency2Icon} width={20} alt="currency" /> */}
                {selectedFromList?.symbol}
                <i className="fa fa-caret-down"></i>
              </button>

              <button
                className={buttonClass}
                style={{ color: "rgb(169, 169, 169)" }}
              >
                <i className="fa fa-plus" aria-hidden="true"></i>
              </button>

              <button
                className="select_drop col-lg-4"
                onClick={() => {
                  setToChainModal(true);
                }}
              >
                {/* <img src={currency1Icon} width={20} alt="currency" /> */}
                {selectedToList?.symbol}
                <i className="fa fa-caret-down"></i>
              </button>
            </div>

            {!enableRemoveLiquidity ? (
              <>
                <div className="mt-3">
                  <label className="select_head_label">Select Slippage</label>

                  <div className="mt-2">
                    <button
                      className="btn tier_btn"
                      onClick={() => {
                        setTierOpen(!tierdrop);
                      }}
                    >
                      <div className="d-flex">
                        <div className="tier_box1">
                          <label>{slippage}%</label>
                          <p>Best for very volatile pairs</p>
                        </div>

                        <div>
                          <label className="select_percentage">
                            {PickPercentage}
                          </label>
                          {tierdrop ? (
                            <label>
                              <i
                                className="fa fa-caret-up"
                                style={{ marginLeft: "10px" }}
                              ></i>
                            </label>
                          ) : (
                            <label>
                              <i
                                className="fa fa-caret-down"
                                style={{ marginLeft: "10px" }}
                              ></i>
                            </label>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* tier option */}

                    {tierdrop ? (
                      <div className="tier_option">
                        <button
                          className="btn w-100"
                          onClick={() => {
                            setSlippage("0.01");
                            setPickPercentage("0% Pick");
                          }}
                        >
                          <div className="d-flex">
                            <div className="tier_box1">
                              <label>0.01%</label>
                              <p>Best for very volatile pairs</p>
                            </div>

                            <div>
                              <label className="select_percentage">
                                0% Pick
                              </label>
                            </div>
                          </div>
                        </button>

                        <button
                          className="btn w-100"
                          onClick={() => {
                            setSlippage("0.5");
                            setPickPercentage("5% Pick");
                          }}
                        >
                          <div className="d-flex">
                            <div className="tier_box1">
                              <label>0.5%</label>
                              <p>Best for very volatile pairs</p>
                            </div>

                            <div>
                              <label className="select_percentage">
                                5% Pick
                              </label>
                            </div>
                          </div>
                        </button>

                        <button
                          className="btn w-100"
                          onClick={() => {
                            setSlippage("0.25");
                            setPickPercentage("95% Pick");
                          }}
                        >
                          <div className="d-flex">
                            <div className="tier_box1">
                              <label>0.25%</label>
                              <p>Best for very volatile pairs</p>
                            </div>

                            <div>
                              <label className="select_percentage">
                                95% Pick
                              </label>
                            </div>
                          </div>
                        </button>

                        <button
                          className="btn w-100"
                          onClick={() => {
                            setSlippage("1");
                            setPickPercentage("0% Pick");
                          }}
                        >
                          <div className="d-flex">
                            <div className="tier_box1">
                              <label>1%</label>
                              <p>Best for very volatile pairs</p>
                            </div>

                            <div>
                              <label className="select_percentage">
                                0% Pick
                              </label>
                            </div>
                          </div>
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="mt-3 d-flex flex-column gap-2">
                  <div className="form-group">
                    <div className="d-flex justify-content-between">
                      <label htmlFor="fromInput">
                        {selectedFromList?.symbol}
                      </label>
                      <p>balance: {selectedFromList?.balance || 0}</p>
                    </div>
                    <input
                      type="number"
                      className="form-control text-white"
                      id="fromInput"
                      aria-describedby="fromInput"
                      placeholder="0.00"
                      style={{ backgroundColor: "rgb(2, 2, 2)" }}
                      value={fromInput}
                      onChange={(e) => {
                        const temp = e.target.value;

                        setFromInput(temp);

                        if (!temp) {
                          setToInput("");
                          return;
                        }

                        console.log(token1Info);
                        if (!token1Info) {
                          return;
                        }

                        if (!isNaN(token1Info.perTokenPrice)) {
                          setToInput(
                            (Number(temp) * token1Info.perTokenPrice).toString()
                          );
                        }
                      }}
                    />
                  </div>
                  <div className="text-center">
                    <p>+</p>
                  </div>
                  <div className="form-group mb-4">
                    <div className="d-flex justify-content-between">
                      <label htmlFor="fromInput">
                        {selectedToList?.symbol}
                      </label>
                      <p>balance: {selectedToList?.balance || 0}</p>
                    </div>
                    <input
                      type="number"
                      className="form-control text-white"
                      id="fromInput"
                      aria-describedby="fromInput"
                      placeholder="0.00"
                      style={{ backgroundColor: "rgb(2, 2, 2)" }}
                      value={toInput}
                      onChange={(e) => {
                        setToInput(e.target.value);

                        if (!e.target.value) {
                          setFromInput("");
                          return;
                        }
                        if (!token0Info) return;

                        if (!isNaN(token0Info.perTokenPrice)) {
                          setFromInput(
                            (
                              Number(e.target.value) * token0Info.perTokenPrice
                            ).toString()
                          );
                        }
                      }}
                    />
                  </div>
                </div>
                {/* <div className="d-flex justify-content-between mt-3">
            <p>Pool Exist </p>
            <b>{poolFound ? "TRUE" : "FALSE"}</b>
          </div> */}
                <div>
                  {token0Approved === "NOT_APPROVED" ? (
                    <button
                      className="btn-primary w-100"
                      onClick={() => {
                        setTransactionStatus({
                          status: "PENDING",
                          title: "Approve Token",
                          message: "Approving your token",
                        });
                        approve0({
                          args: [ROUTER_ADDRESS[chainId], MaxUint256],
                        });
                      }}
                      disabled={approve0Loading}
                    >
                      {approve0Loading
                        ? `Approving ${selectedFromList?.symbol}`
                        : `Approve ${selectedFromList?.symbol}`}
                    </button>
                  ) : token0Approved === "INSUFFICIENT_FUND" ? (
                    <button className="btn-primary w-100" disabled>
                      Insufficient {selectedFromList?.symbol}{" "}
                    </button>
                  ) : token0Approved === "EMPTY_INPUT" ? (
                    <button className="btn-primary w-100" disabled>
                      Enter an Amount
                    </button>
                  ) : token1Approved === "NOT_APPROVED" ? (
                    <button
                      className="btn-primary w-100"
                      disabled={approve1Loading}
                      onClick={() => {
                        setTransactionStatus({
                          status: "PENDING",
                          title: "Approve Token",
                          message: "Approving your token",
                        });
                        approve1({
                          args: [ROUTER_ADDRESS[chainId], MaxUint256],
                        });
                      }}
                    >
                      {approve1Loading
                        ? `Approving ${selectedToList?.symbol}`
                        : `Approve ${selectedToList?.symbol}`}
                    </button>
                  ) : token1Approved === "INSUFFICIENT_FUND" ? (
                    <button className="btn-primary w-100" disabled>
                      Insufficient {selectedToList?.symbol}{" "}
                    </button>
                  ) : !selectedFromList?.tokenAddress ||
                    !selectedToList?.tokenAddress ? (
                    <button
                      className="btn-primary w-100"
                      onClick={() => {
                        let token = "";
                        let tokenAmount = BigInt(0);
                        let tokenAmountMin = BigInt(0);
                        let ethAmount = BigInt(0);
                        let ethAmountMin = BigInt(0);
                        if (!selectedFromList?.tokenAddress)
                          token = selectedToList?.tokenAddress || "";
                        else token = selectedFromList?.tokenAddress;

                        if (!selectedFromList?.tokenAddress) {
                          tokenAmount = parseUnits(
                            toInput,
                            Number(selectedToList?.decimals)
                          );
                          tokenAmountMin = parseUnits(
                            calcAmountWithSlippage(
                              toInput as any,
                              slippage
                            ).toString(),
                            Number(selectedToList?.decimals)
                          );
                          ethAmount = parseUnits(fromInput, Number(18));
                          ethAmountMin = parseUnits(
                            calcAmountWithSlippage(
                              fromInput as any,
                              slippage
                            ).toString(),
                            Number(18)
                          );
                        } else {
                          tokenAmount = parseUnits(
                            fromInput,
                            Number(selectedFromList?.decimals)
                          );
                          tokenAmountMin = parseUnits(
                            calcAmountWithSlippage(
                              fromInput as any,
                              slippage
                            ).toString(),
                            Number(selectedFromList?.decimals)
                          );
                          ethAmount = parseUnits(toInput, Number(18));
                          ethAmountMin = parseUnits(
                            calcAmountWithSlippage(
                              toInput as any,
                              slippage
                            ).toString(),
                            Number(18)
                          );
                        }

                        setTransactionStatus({
                          status: "PENDING",
                          title: "Add Liquidity",
                          message:
                            "Your transaction is on process,please wait...",
                        });
                        addLiquidityETH({
                          args: [
                            token as any,
                            tokenAmount,
                            tokenAmountMin,
                            ethAmountMin,
                            address as any,
                            BigInt(Date.now() + 1000),
                          ],
                          value: ethAmount,
                        });
                      }}
                    >
                      Add Liquidity 8BIT
                    </button>
                  ) : (
                    <button
                      className="btn-primary d-block w-100"
                      onClick={() => {
                        setTransactionStatus({
                          status: "PENDING",
                          title: "Add liquidity",
                          message:
                            "Adding liquidity please wait. It will take few miuntes to complete",
                        });

                        const tokenA = parseUnits(
                          fromInput,
                          Number(selectedFromList?.decimals)
                        );
                        const tokenAMin = parseUnits(
                          calcAmountWithSlippage(
                            fromInput as any,
                            slippage
                          ).toString(),
                          Number(selectedFromList?.decimals)
                        );
                        const tokenB = parseUnits(toInput, Number(18));
                        const tokenBMin = parseUnits(
                          calcAmountWithSlippage(
                            toInput as any,
                            slippage
                          ).toString(),
                          Number(18)
                        );
                        setTransactionStatus({
                          status: "PENDING",
                          title: "Add Liquidity",
                          message:
                            "Your transaction is on process,please wait...",
                        });
                        addLiquidity({
                          args: [
                            selectedFromList?.tokenAddress as any,
                            selectedToList?.tokenAddress as any,
                            tokenA,
                            tokenB,
                            tokenAMin,
                            tokenBMin,
                            address as any,
                            BigInt(Date.now() + 1000),
                          ],
                        });
                      }}
                    >
                      Add Liquidity
                    </button>
                  )}
                </div>
                {pairInfo &&
                  pairInfo?.token0.share > 0 &&
                  pairInfo?.token1.share > 0 && (
                    <button
                      className="btn-primary w-100"
                      onClick={() => setEnableRemoveLiquidity(true)}
                    >
                      Remove Liquidity
                    </button>
                  )}
              </>
            ) : pairInfo ? (
              <RemoveLiquidity
                pairInfo={pairInfo}
                handleClose={() => setEnableRemoveLiquidity(false)}
                slippage={slippage}
              />
            ) : null}
            <div className="mt-3">
              <div className="d-flex align-items-center justify-content-between">
                <p>Fee</p>
                <b>2%</b>
              </div>
              {/* {poolFound && (
          <div className="mt-1">
            <p>Gas fees will be higher than usual due to initialization of the pool.</p>
          </div>
        )} */}
            </div>

            {/* <div className="mt-3">
        <label className="select_head_label" style={{ fontSize: "14px" }}>
          Set Starting Price
        </label>

        <label className="mt-2" style={{ fontSize: "14px" }}>
          To initialize this pool, select a starting price for the pool then enter your liquidity
          price range.
        </label>

        <div>
          <input type="text" className="pool_input" placeholder="0.0" />

          <table className="w-100 pool_table mt-3">
            <tr>
              <td>Starting Price</td>

              <td>-</td>
            </tr>

            <tr>
              <td>Market Price</td>

              <td>
                <div>
                  <i className="fa fa-refresh mx-2" aria-hidden="true"></i>
                  <label>1 BNB = 25000 w8Bit</label>

                  <button className="swap_btn mx-1">
                    <i className="fa fa-exchange" aria-hidden="true"></i>
                  </button>
                </div>
              </td>
            </tr>
          </table>

          <hr style={{ color: "rgb(80, 80, 80)" }} />

          <label>Gas fees will be higher than usual due to initialization of the pool.</label>
        </div>
      </div> */}

            <SelectTokenModal
              openModal={fromChainModal}
              setOpenModal={setFromChainModal}
              selectedToken={selectedFromList}
              setSelectedToken={setSelectedFromList}
            />
            <SelectTokenModal
              openModal={toChainModal}
              setOpenModal={setToChainModal}
              selectedToken={selectedToList}
              setSelectedToken={setSelectedToList}
            />
          </div>
        </div>
      </div>
      {chainId === 8088 && selectedFromList && selectedToList && (
            <Chart
              token0={
                selectedFromList?.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId]
              }
              token1={
                selectedToList?.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId]
              }
            />
          )}

    </div>

    {chainId === 8088 && selectedFromList && selectedToList && pairInfo?.pairAddress !== '0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7' && (
  <TransactionNormal
    token0={
      selectedFromList?.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId]
    }
    token1={
      selectedToList?.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId]
    }
    pairAddress={pairInfo?.pairAddress || ''}
  />
)}


{chainId === 8088 &&
  selectedFromList &&
  selectedToList &&
 pairInfo?.pairAddress==='0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7' && (
    <Transaction
      token0={
        selectedFromList.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId]
      }
      token1={
        selectedToList.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId]
      }
    />
  )}

    </div>
  );
};

export default EnableLiquidity;
