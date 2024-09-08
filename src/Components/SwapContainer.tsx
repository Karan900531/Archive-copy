import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useWeb3Modal } from "@web3modal/react";
import {
  erc20ABI,
  readContracts,
  useAccount,
  useBalance,
  useChainId,
  useContractRead,
  useContractWrite,
  useSwitchNetwork,
  useWaitForTransaction,
} from "wagmi";
import firebase from "firebase/app";
import { initializeApp } from "firebase/app";
import {
  getDatabase,
  ref as dataRef,
  get,
  push,
  set,
  update,
  Database,
} from "firebase/database";
import { useDebounceValue } from "usehooks-ts";
import Chart from "./Chart";
import {
  FACTORY_ADDRESS,
  ROUTER_ADDRESS,
  WRAPPED_TOKEN_ADDRESS,
  defaultNativeTokens,
  usdtTokenAddress,
} from "../utils/address";
import { routerABI } from "../utils/abis/routerABI";
import { formatUnits, parseEther, parseUnits, zeroAddress } from "viem";
import TokenInput from "./TokenInput";
import { IToken } from "../constants/types";
import { MaxUint256, formatEther } from "ethers";
import { useTransactionStore } from "../store/transactionStore";
import { getTokenBalance, getTotalLiquidity } from "../utils/liquidity";
import { formatNumber } from "../utils/helpers";
import { wrappedERC20ABI } from "../utils/abis/wrappedERC20ABI";
import uniswap from "../Assets/uniswap.png";
import prodex_icon from "../Assets/prodex_icon.png";
import PCS from "../Assets/PCS.ico";
import LiquidityInfoCard from "./LiquidityInfoCard";
import { factoryABI } from "../utils/abis/factoryABI";
import { pairABI } from "../utils/abis/pairABI";

const dropdowList = [
  // {
  //   icon: prodex_icon,
  //   name: "Prodex Testnet",
  //   chainId: 3124,
  // },
  {
    icon: prodex_icon,
    name: "Prodex",
    chainId: 8088,
  },

  {
    icon: PCS,
    name: "PCS",
    chainId: 56,
  },
];
const SwapContainer = () => {
  const [slippageaction, setSlippageaction] = useState(false);
  const [selectedSlippage, setSelectedSlippage] = useState("0.5");
  const [MoreInfo, setMoreInfo] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const { open } = useWeb3Modal();
  const { address } = useAccount();
  const chainId = useChainId();
  const [nativePrice, setNativePrice] = useState();
  const [fromInput, setFromInput] = useState("");
  const [token0, setToken0] = useState("");
  const [token1, setToken1] = useState("");

  const [hash, setHash] = useState<any>();
  const [price, setPrice] = useState<any>();

  const [toInput, setToInput] = useState("");
  const [debouncedValue] = useDebounceValue(fromInput, 500);
  const setTransactionStatus = useTransactionStore(
    (store) => store.setTransactionStatus
  );
  const [pairInfo, setPairInfo] = useState({ totalSupply: 0 });
  const [selectedToList, setSelectedToList] = useState<IToken | null>(null);
  const [selectedFromList, setSelectedFromList] = useState<IToken | null>(null);
  const { data } = useBalance({ address: address });
  const [openDropdown, setOpenDropdown] = useState(false);
  const { switchNetwork } = useSwitchNetwork();

  const { data: pair } = useContractRead({
    abi: factoryABI,
    address: FACTORY_ADDRESS[chainId],
    functionName: "getPair",
    args: [
      selectedFromList?.tokenAddress || (WRAPPED_TOKEN_ADDRESS[chainId] as any),
      selectedToList?.tokenAddress || (WRAPPED_TOKEN_ADDRESS[chainId] as any),
    ],
  });
  const { data: totalSupply, isLoading: totalSupplyLoading } = useContractRead({
    abi: pairABI,
    address: pair as any,
    functionName: "totalSupply",
  });

  const currentNetwork = useMemo(() => {
    return dropdowList.find((f) => f.chainId === chainId);
  }, [chainId]);

  const handleGetToToken = useCallback(async () => {
    const defaultToToken = usdtTokenAddress.find((f) => f.chainId === chainId);

    if (defaultToToken) {
      setSelectedToList({
        tokenAddress: defaultToToken.tokenAddress,
        decimals: defaultToToken.decimals,
        symbol: defaultToToken.symbol,
        balance: await getTokenBalance(defaultToToken.tokenAddress, address),
        chainId: defaultToToken.chainId,
      });
    }
  }, [address, chainId]);

  useEffect(() => {
    handleGetToToken();
  }, [handleGetToToken]);

  useEffect(() => {
    const defaultNativeToken = defaultNativeTokens.find(
      (f) => f.chainId === chainId
    );

    if (defaultNativeToken) {
      setSelectedFromList({
        decimals: defaultNativeToken.decimals,
        tokenAddress: null,
        symbol: defaultNativeToken.symbol,
        balance: 0,
        chainId: defaultNativeToken.chainId,
      });
    }
  }, [chainId, address]);

  useEffect(() => {
    if (!data) return;

    setSelectedFromList((f) =>
      f ? { ...f, balance: Number(data.formatted) } : null
    );
  }, [data]);

  useMemo(async () => {
    if (address && debouncedValue) {
      try {
        if (Number(debouncedValue) <= 0) return;
        if (!selectedFromList || !selectedToList) return;

        if (
          !Boolean(selectedFromList?.tokenAddress) &&
          selectedToList?.tokenAddress?.toLowerCase() ===
            WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase()
        ) {
          setToInput(debouncedValue);
          return;
        }

        if (
          !Boolean(selectedToList?.tokenAddress) &&
          selectedFromList?.tokenAddress?.toLowerCase() ===
            WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase()
        ) {
          setToInput(debouncedValue);
          return;
        }

        const fromToken =
          selectedFromList.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId];
        const toToken =
          selectedToList.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId];

        setIsLoading(true);

        const data = await readContracts({
          contracts: [
            {
              abi: routerABI,
              address: ROUTER_ADDRESS[
                chainId as keyof typeof ROUTER_ADDRESS
              ] as any,
              functionName: "getAmountsOut",
              args: [
                parseUnits(debouncedValue as any, selectedFromList.decimals),
                [fromToken as any, toToken as any],
              ],
            },
          ],
        });
        setIsLoading(false);
        console.log(data);

        if (data["0"].result) {
          const tempBalance = formatUnits(
            data["0"].result[1],
            selectedToList.decimals as any
          );
          setToInput(tempBalance);
        }
      } catch (error) {
        console.log(error);
        setToInput("0");
      }
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedValue, address, chainId]);

  const refetchValue = async () => {
    if (address && debouncedValue) {
      try {
        if (Number(debouncedValue) <= 0) return;
        if (!selectedFromList || !selectedToList) return;

        if (
          !Boolean(selectedFromList?.tokenAddress) &&
          selectedToList?.tokenAddress?.toLowerCase() ===
            WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase()
        ) {
          setToInput(debouncedValue);
          return;
        }

        if (
          !Boolean(selectedToList?.tokenAddress) &&
          selectedFromList?.tokenAddress?.toLowerCase() ===
            WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase()
        ) {
          setToInput(debouncedValue);
          return;
        }

        const fromToken =
          selectedFromList.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId];
        const toToken =
          selectedToList.tokenAddress || WRAPPED_TOKEN_ADDRESS[chainId];

        setIsLoading(true);

        const data = await readContracts({
          contracts: [
            {
              abi: routerABI,
              address: ROUTER_ADDRESS[
                chainId as keyof typeof ROUTER_ADDRESS
              ] as any,
              functionName: "getAmountsOut",
              args: [
                parseUnits(debouncedValue as any, selectedFromList.decimals),
                [fromToken as any, toToken as any],
              ],
            },
          ],
        });
        setIsLoading(false);
        console.log(data);

        if (data["0"].result) {
          const tempBalance = formatUnits(
            data["0"].result[1],
            selectedToList.decimals as any
          );
          setToInput(tempBalance);
        }
      } catch (error) {
        console.log(error);
        setToInput("0");
      }
    }
  };

  const handleGetPairInfo = useCallback(async () => {
    try {
      if (!selectedFromList || !selectedToList) return;

      const data = await getTotalLiquidity(
        chainId,
        selectedFromList,
        selectedToList
      );
      if (data) {
        setPairInfo(data);
      }
    } catch (error) {
      console.log(error);
    }
  }, [selectedFromList, selectedToList, chainId]);

  useEffect(() => {
    handleGetPairInfo();
  }, [handleGetPairInfo]);

  const SwapCurrency = () => {
    setSelectedFromList(selectedToList);
    setSelectedToList(selectedFromList);
    setFromInput(toInput);
    setToInput(fromInput);
  };

  const firebaseConfig = {
    apiKey: "AIzaSyBB58xp4eCEEZQBpl4MxTFy6neYRi3u08E",
    authDomain: "trade-72ac8.firebaseapp.com",
    databaseURL: "https://trade-72ac8-default-rtdb.firebaseio.com",
    projectId: "trade-72ac8",
    storageBucket: "trade-72ac8.appspot.com",
    messagingSenderId: "551388964718",
    appId: "1:551388964718:web:34cc942c546d24c669837f",
    measurementId: "G-T79ZTREVMW",
  };
  const app = initializeApp(firebaseConfig);
  const database: Database = getDatabase(initializeApp(firebaseConfig));

  const newUserRef = push(dataRef(database, `nativeTrades/`));
  const newTxn = push(dataRef(database, `nativeTxnHistory/`));

  const newTxnHist = push(dataRef(database, `txnHistory/${pair}`));
  const prices = push(dataRef(database, `prices/${pair}`));

  const { data: token0Allowance, refetch: refetchAllowance } = useContractRead({
    abi: erc20ABI,
    address: selectedFromList?.tokenAddress as any,
    functionName: "allowance",
    args: [
      address as any,
      ROUTER_ADDRESS[chainId as keyof typeof ROUTER_ADDRESS] as any,
    ],
  });
  const { data: token0Balance } = useContractRead({
    abi: erc20ABI,
    address: selectedFromList?.tokenAddress as any,
    functionName: "balanceOf",
    args: [address as any],
  });

  const {
    write: approveToken0,
    error: approveError,
    data: approveToken0Data,
  } = useContractWrite({
    abi: erc20ABI,
    address: selectedFromList?.tokenAddress as any,
    functionName: "approve",
  });
  const { isSuccess: approveToken0DataSuccess } = useWaitForTransaction({
    hash: approveToken0Data?.hash,
  });

  const {
    write: swapExactTokensForTokens,
    error: error1,
    data: swapExactTokensForTokensData,
  } = useContractWrite({
    abi: routerABI,
    address: ROUTER_ADDRESS[chainId as keyof typeof ROUTER_ADDRESS] as any,
    functionName: "swapExactTokensForTokens",
  });
  const { isSuccess: swapExactTokensForTokensSuccess } = useWaitForTransaction({
    hash: swapExactTokensForTokensData?.hash,
  });

  const {
    write: swapExactTokensForETH,
    error: error2,
    data: swapExactTokensForETHData,
  } = useContractWrite({
    abi: routerABI,
    address: ROUTER_ADDRESS[chainId as keyof typeof ROUTER_ADDRESS] as any,
    functionName: "swapExactTokensForETH",
  });
  const { isSuccess: swapExactTokensForETHSuccess } = useWaitForTransaction({
    hash: swapExactTokensForETHData?.hash,
  });

  const {
    write: swapExactETHForTokens,
    error: error3,
    data: swapExactETHForTokensData,
  } = useContractWrite({
    abi: routerABI,
    address: ROUTER_ADDRESS[chainId as keyof typeof ROUTER_ADDRESS] as any,
    functionName: "swapExactETHForTokens",
    value: BigInt(0),
  });
  const { isSuccess: swapExactETHForTokensSuccess } = useWaitForTransaction({
    hash: swapExactETHForTokensData?.hash,
  });

  const {
    write: deposit,
    error: depositError,
    data: depositData,
  } = useContractWrite({
    abi: wrappedERC20ABI,
    address: WRAPPED_TOKEN_ADDRESS[
      chainId as keyof typeof ROUTER_ADDRESS
    ] as any,
    functionName: "deposit",
    value: BigInt(0),
  });
  const { isSuccess: depositSuccess } = useWaitForTransaction({
    hash: depositData?.hash,
  });

  const {
    write: withdraw,
    error: withdrawError,
    data: withdrawData,
  } = useContractWrite({
    abi: wrappedERC20ABI,
    address: WRAPPED_TOKEN_ADDRESS[
      chainId as keyof typeof ROUTER_ADDRESS
    ] as any,
    functionName: "withdraw",
  });
  const { isSuccess: withdrawSuccess } = useWaitForTransaction({
    hash: withdrawData?.hash,
  });

  useEffect(() => {
    if (depositSuccess) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Swap Token",
        message: "Transaction completed successfully",
      });
    }
  }, [depositSuccess]);

  useEffect(() => {
    if (approveToken0DataSuccess) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Swap Token",
        message: "Transaction completed successfully",
      });

      setTimeout(() => {
        refetchAllowance();
      }, 2000);
    }
  }, [approveToken0DataSuccess]);

  useEffect(() => {
    if (withdrawSuccess) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Swap Token",
        message: "Transaction completed successfully",
      });
    }
  }, [withdrawSuccess]);

  useEffect(() => {
    if (
      swapExactETHForTokensSuccess &&
      selectedToList?.tokenAddress ===
        "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5" &&
      chainId === 8088
    ) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Swap Token",
        message: "Transaction completed successfully",
      });
      // setHash(swapExactETHForTokensData?.hash);
      const transactionDetails = {
        price: price,
        time: new Date().toISOString(),
      };
      const txnHistory = {
        price: price,
        amount: fromInput,
        address: address,
        pairAddress: pair,
        txnHash: swapExactETHForTokensData?.hash,
        type: "sell",
        recieved: toInput,
        time: new Date().toISOString(),
      };
      set(newUserRef, transactionDetails);
      set(newTxn, txnHistory);
      console.log("saved");
      update(dataRef(database, `nativePrice`), { price: price });
    }
  }, [swapExactETHForTokensSuccess]);

  useEffect(() => {
    if (
      swapExactETHForTokensSuccess &&
      selectedToList?.tokenAddress !==
        "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5" &&
      chainId === 8088
    ) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Swap Token",
        message: "Transaction completed successfully",
      });
      // setHash(swapExactETHForTokensData?.hash);
      console.log(nativePrice);

      const transactionDetails = {
        price: 1 / price,
        time: new Date().toISOString(),
      };

      const txnHistory = {
        price: price,
        amount: fromInput,
        address: address,
        priceUsd: nativePrice
          ? (Number(nativePrice) / Number(price))
          : undefined,
        type: "buy",
        fromSymbol: selectedFromList?.symbol,
        toSymbol: selectedToList?.symbol,

        priceNative: 1 / price,
        pairAddress: pair,
        txnHash: swapExactETHForTokensData?.hash,
        received: toInput,
        time: new Date().toISOString(),
      };

      // set(newUserRef, transactionDetails);
      set(prices, transactionDetails);

      set(newTxnHist, txnHistory);
      console.log("saved" + txnHistory);
    }
  }, [swapExactETHForTokensSuccess]);

  useEffect(() => {
    if (
      swapExactTokensForETHSuccess &&
      selectedFromList?.tokenAddress ===
        "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5" &&
      chainId === 8088
    ) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Swap Token",
        message: "Transaction completed successfully",
      });

      const transactionDetails = {
        price: price,
        time: new Date().toISOString(),
      };
      const txnHistory = {
        price: price,
        amount: fromInput,
        address: address,
        type: "buy",
        pairAddress: pair,
        txnHash: swapExactTokensForETHData?.hash,
        recieved: toInput,
        time: new Date().toISOString(),
      };
      set(newUserRef, transactionDetails);
      set(newTxn, txnHistory);
      console.log("saved" + swapExactTokensForETHData?.hash);
      update(dataRef(database, `nativePrice`), { price: price });
    }
  }, [swapExactTokensForETHSuccess]);

  useEffect(() => {
    if (
      swapExactTokensForETHSuccess &&
      selectedFromList?.tokenAddress !==
        "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5" &&
      chainId === 8088
    ) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Swap Token",
        message: "Transaction completed successfully",
      });

      const transactionDetails = {
        price: 1 / price,
        time: new Date().toISOString(),
      };
      const txnHistory = {
        price: price,
        amount: fromInput,
        address: address,
        // priceUsd: 1 /price * nativePrice,
        priceUsd: nativePrice ? (Number(nativePrice) / Number(price))  : null,
        fromSymbol: selectedFromList?.symbol,
        toSymbol: selectedToList?.symbol,
        type: "sell",
        priceNative: 1 / price,
        pairAddress: pair,
        txnHash: swapExactTokensForETHData?.hash,
        received: toInput,
        time: new Date().toISOString(),
      };
      console.log("saved" + swapExactTokensForETHData?.hash);

      set(prices, transactionDetails);
      set(newTxnHist, txnHistory);
    }
  }, [swapExactTokensForETHSuccess]);

  useEffect(() => {
    if (swapExactTokensForTokensSuccess && chainId === 8088) {
      setTransactionStatus({
        status: "SUCCESS",
        title: "Swap Token",
        message: "Transaction completed successfully",
      });

      if (
        selectedToList?.tokenAddress ===
          "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5" &&
        selectedFromList?.tokenAddress ===
          "0x0cA45E0779FAE177F26f6abF459CF03d9B23D012"
      ) {
        // setPrice(parseFloat(toInput) / parseFloat(fromInput));

        const transactionDetails = {
          price: price,
          time: new Date().toISOString(),
        };
        const txnHistory = {
          price: price,
          amount: fromInput,
          address: address,
          pairAddress: pair,
          fromSymbol: selectedFromList?.symbol,
          toSymbol: selectedToList?.symbol,
          txnHash: swapExactTokensForTokensData?.hash,
          type: "sell",
          recieved: toInput,
          time: new Date().toISOString(),
        };
        set(newUserRef, transactionDetails);
        set(newTxn, txnHistory);
        console.log("saved");
        update(dataRef(database, `nativePrice`), { price: price });
      } else {
        if ( selectedToList?.tokenAddress ===
          "0x0cA45E0779FAE177F26f6abF459CF03d9B23D012" &&
        selectedFromList?.tokenAddress ===
          "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5"){
            // setPrice(parseFloat(fromInput) / parseFloat(toInput));

            const transactionDetails = {
              price: price,
              time: new Date().toISOString(),
            };
            const txnHistory = {
              price: price,
              amount: fromInput,
              address: address,
              type: "buy",
              fromSymbol: selectedFromList?.symbol,
              toSymbol: selectedToList?.symbol,
              pairAddress: pair,
              txnHash: swapExactTokensForTokensData?.hash,
              recieved: toInput,
              time: new Date().toISOString(),
            };
            set(newUserRef, transactionDetails);
            set(newTxn, txnHistory);
            console.log("saved" + swapExactTokensForETHData?.hash);
            update(dataRef(database, `nativePrice`), { price: price });
          }
      }
    }
  }, [swapExactTokensForTokensSuccess]);

  const fetchNativePrice = async () => {
    const nativePriceRef = dataRef(database, "nativePrice");
    const snapshot = await get(nativePriceRef);
    if (snapshot.exists()) {
      console.log("Updated nativePrice:", snapshot.val());
      setNativePrice(snapshot.val().price);
    } else {
      console.log("No nativePrice data available");
    }
  };

  fetchNativePrice();


  useEffect(() => {
    if (approveError) {
      setTransactionStatus({
        status: "ERROR",
        title: "Approve Token",
        message: `something went wrong`,
      });
    }
  }, [approveError]);

  useEffect(() => {
    if (depositError) {
      setTransactionStatus({
        status: "ERROR",
        title: "Swap Token",
        message: `something went wrong`,
      });
    }
  }, [depositError]);

  useEffect(() => {
    if (withdrawError) {
      setTransactionStatus({
        status: "ERROR",
        title: "Swap Token",
        message: `something went wrong`,
      });
    }
  }, [withdrawError]);

  useEffect(() => {
    if (error1) {
      setTransactionStatus({
        status: "ERROR",
        title: "Swap Token",
        message: `something went wrong`,
      });
    }
  }, [error1]);

  useEffect(() => {
    if (error2) {
      setTransactionStatus({
        status: "ERROR",
        title: "Swap Token",
        message: `something went wrong`,
      });
    }
  }, [error2]);

  useEffect(() => {
    if (error3) {
      setTransactionStatus({
        status: "ERROR",
        title: "Swap Token",
        message: `something went wrong`,
      });
    }
  }, [error3]);

  const [reserves, setReserves] = useState({ reserve0: 0, reserve1: 0 });

  const handleSwap = async () => {
    try {
      if (!address) return;

      if (!selectedFromList || !selectedToList) {
        console.log("TOKEN0 OR TOKEN1 MISSING");
        return;
      }

      const getTokens = async () => {
        try {
          const data = await readContracts({
            contracts: [
              {
                abi: pairABI,
                address: pair as any,
                functionName: "token0",
              },
              {
                abi: pairABI,
                address: pair as any,
                functionName: "token1",
              },
            ],
          });

          if (data["0"].result && data["1"].result) {
            const token0 = data["0"].result;
            const token1 = data["1"].result;

            console.log("Token0 Address:", token0); // Log the token0 address
            console.log("Token1 Address:", token1); // Log the token1 address
            setToken0(token0);
            setToken1(token1);
          }
        } catch (error) {
          console.error("Error fetching token addresses:", error);
          return null;
        }
      };
      getTokens();

      const getReserves = async () => {
        try {
          const data = await readContracts({
            contracts: [
              {
                abi: pairABI,
                address: pair as any,
                functionName: "getReserves",
              },
            ],
          });

          if (data["0"].result) {
            const reserves = {
              reserve0: Number(
                formatUnits(data["0"].result[0], selectedFromList.decimals)
              ),
              reserve1: Number(
                formatUnits(data["0"].result[1], selectedToList.decimals)
              ),
            };

            console.log("Reserves:", reserves); // Log the reserves to the console
            setReserves(reserves);

            if (token0 === selectedFromList.tokenAddress) {
              // Check if reserve0 exceeds 15% of fromInput
              const maxReserve0 = reserves.reserve0 * 0.15; // 15% of fromInput

              console.log(maxReserve0);
              if (Number(fromInput) > maxReserve0) {
                setTransactionStatus({
                  status: "ERROR",
                  title: "Price Impact",
                  message: "Price Impact is more than 15% !",
                });
                return false;
                // Return false to stop the swap
              } else {
                if (token1 === selectedFromList.tokenAddress) {
                  // Check if reserve0 exceeds 15% of fromInput
                  const fromInputAmount = Number(fromInput); // Convert fromInput to a number if it's not already
                  const maxReserve0 = reserves.reserve1 * 0.15; // 15% of fromInput

                  console.log(maxReserve0);

                  if (Number(fromInput) > maxReserve0) {
                    setTransactionStatus({
                      status: "ERROR",
                      title: "Price Impact",
                      message: "Price Impact is more than 15% !",
                    });
                    return false;
                  }
                }
              }
            }

            return true; // Return true to proceed with the swap
          }
        } catch (error) {
          console.error("Error fetching reserves:", error);
          return false;
        }
      };

      // Call getReserves and check if reserves are acceptable
      const reservesOk = await getReserves();
      if (!reservesOk) return; // Stop the swap if reserves are not acceptable

   
      setTransactionStatus({
        status: "PENDING",
        title: "Swap Token",
        message: "Please wait your transaction is on process...",
      });

      if (!selectedFromList.tokenAddress) {
        const path = [
          WRAPPED_TOKEN_ADDRESS[chainId],
          selectedToList.tokenAddress,
        ];
        const amountOut =
          Number(toInput) - (Number(selectedSlippage) / 100) * Number(toInput);
        const limitMinAmount = String(amountOut).slice(0, 18);

        if (
          selectedToList.tokenAddress ===
            "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5" &&
          chainId === 8088
        ) {
          await swapExactETHForTokens({
            args: [
              parseEther(limitMinAmount as any),
              path,
              address,
              BigInt(Date.now() + 1000),
            ],
            value: parseEther(fromInput as any),
          });
          setPrice(parseFloat(toInput) / parseFloat(fromInput));
        } else {
          await swapExactETHForTokens({
            args: [
              parseEther(limitMinAmount as any),
              path,
              address,
              BigInt(Date.now() + 1000),
            ],
            value: parseEther(fromInput as any),
          });

          setPrice(parseFloat(toInput) / parseFloat(fromInput));

          // price = parseFloat(toInput) / parseFloat(fromInput);
        }
      } else if (!selectedToList.tokenAddress) {
        const path = [
          selectedFromList.tokenAddress,
          WRAPPED_TOKEN_ADDRESS[chainId],
        ];
        const amountOut =
          Number(toInput) - (Number(selectedSlippage) / 100) * Number(toInput);
        const limitMinAmount = String(amountOut).slice(0, 18);
        let price;

        if (
          selectedFromList.tokenAddress ===
            "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5" &&
          chainId === 8088
        ) {
          await swapExactTokensForETH({
            args: [
              parseEther(fromInput as any),
              parseEther(limitMinAmount as any),
              path,
              address,
              BigInt(Date.now() + 1000),
            ],
          });
          // price = parseFloat(fromInput) / parseFloat(fromInput);
          setPrice(parseFloat(fromInput) / parseFloat(toInput));
        } else {
          await swapExactTokensForETH({
            args: [
              parseEther(fromInput as any),
              parseEther(limitMinAmount as any),
              path,
              address,
              BigInt(Date.now() + 1000),
            ],
          });

          price = parseFloat(fromInput) / parseFloat(toInput);
          setPrice(parseFloat(fromInput) / parseFloat(toInput));

          console.log(nativePrice);
        }
      } else {
        const path = [
          selectedFromList.tokenAddress,
          selectedToList.tokenAddress,
        ];
        const amountOut =
          Number(toInput) - (Number(selectedSlippage) / 100) * Number(toInput);
        const limitMinAmount = String(amountOut).slice(0, 18);

        swapExactTokensForTokens({
          args: [
            parseEther(fromInput as any),
            parseEther(limitMinAmount as any),
            path as any,
            address,
            BigInt(Date.now() + 1000),
          ],

          
        })
        
        if (
          selectedToList?.tokenAddress ===
            "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5" &&
          selectedFromList?.tokenAddress ===
            "0x0cA45E0779FAE177F26f6abF459CF03d9B23D012"
        ) {
          setPrice(parseFloat(toInput) / parseFloat(fromInput));}
          else {
            if (
              selectedToList?.tokenAddress ===
                "0x0cA45E0779FAE177F26f6abF459CF03d9B23D012" &&
              selectedFromList?.tokenAddress ===
                "0xAD418b9A3D3D59CEc5BB7737b89cC75daFa198e5"
            ) {
              setPrice(parseFloat(fromInput) / parseFloat(toInput));}
              else {
                
              }
          }
          ;
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleApprove = () => {
    if (!address) return;

    setTransactionStatus({
      status: "PENDING",
      title: "Approve Token",
      message: "Approving your token. please wait",
    });
    approveToken0({
      args: [
        ROUTER_ADDRESS[chainId as keyof typeof ROUTER_ADDRESS] as any,
        MaxUint256,
      ],
    });
  };

  const isApproved = useMemo(() => {
    if (!selectedFromList) return false;
  
    if (!selectedFromList.tokenAddress) return true;
  
    if (
      selectedFromList.tokenAddress.toLowerCase() ===
        WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase() &&
      !selectedToList?.tokenAddress
    )
      return true;
  
    if (!token0Allowance || !token0Balance) return false;
  
    const input = BigInt(parseUnits(fromInput as any, Number(selectedFromList.decimals)).toString());
  
    // Convert token0Allowance to bigint if it's not already
    const allowance = BigInt(token0Allowance.toString());
  
    // Check if allowance is sufficient using the >= operator
    return allowance >= input;
  }, [token0Allowance, selectedFromList, token0Balance, selectedToList, fromInput]);
  
  
  const handleApproveClick = async () => {
    await handleApprove();
  };
  
  const handleSwapClick = async () => {
    if (!Boolean(selectedFromList?.tokenAddress) &&
        selectedToList?.tokenAddress?.toLowerCase() ===
        WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase()) {
      setTransactionStatus({
        status: "PENDING",
        title: "Swap Token",
        message: "Please wait, your transaction is in process...",
      });
      deposit({ value: parseEther(fromInput as any) });
    } else if (!Boolean(selectedToList?.tokenAddress) &&
               selectedFromList?.tokenAddress?.toLowerCase() ===
               WRAPPED_TOKEN_ADDRESS[chainId]?.toLowerCase()) {
      setTransactionStatus({
        status: "PENDING",
        title: "Swap Token",
        message: "Please wait, your transaction is in process...",
      });
      withdraw({ args: [parseEther(fromInput as any)] });
    } else {
      handleSwap();
    }
  };
  return (
    <div className="px-3">
      <div className="grid-container" style={{ margin: "50px auto" }}>
        <div className="swap-div2" style={{ height: "fit-content" }}>
          <div
            className=" d-flex justify-content-between align-items-center"
            style={{ padding: "20px 0" }}
          >
            <h3>Swap</h3>
            <div>
              <button
                className="swap_list_btn"
                style={{ width: "fit-content", alignItems: "center" }}
                onClick={() => {
                  setOpenDropdown((d) => !d);
                }}
              >
                <img src={currentNetwork?.icon} alt="swap_logo" />
                <label style={{ paddingRight: "10px" }}>
                  {currentNetwork?.name}
                </label>
                <label>
                  <i className="fa fa-angle-down"></i>
                </label>
              </button>

              {openDropdown ? (
                <div className="swap_list_option">
                  <ul>
                    {dropdowList.map((m) => (
                      <li key={m.name} style={{ cursor: "pointer" }}>
                        <button
                          style={{ cursor: "pointer" }}
                          onClick={() => {
                            switchNetwork?.(m.chainId);
                            setOpenDropdown(false);
                          }}
                        >
                          <img src={m.icon} alt="swap_logo" />
                          <label>{m.name}</label>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
          <div>
            <TokenInput
              selectedToken={selectedFromList}
              value={fromInput}
              setValue={setFromInput}
              setSelectedToken={setSelectedFromList}
              fromToken
            />

            <div className="d-flex mx-3 mt-3 justify-content-between">
              <div style={{ cursor: "pointer" }} onClick={() => refetchValue()}>
                <i
                  className="fa fa-refresh mx-1"
                  style={{ color: "rgb(169, 169, 169)" }}
                  aria-hidden="true"
                ></i>
                <label
                  style={{
                    fontSize: "12px",
                    fontWeight: "500",
                    color: "rgb(169, 169, 169)",
                  }}
                >
                  {isLoading ? "Calculating..." : ""}
                </label>
              </div>

              <div>
                {/* <label className='price_alert'>
                                    <i className="fa fa-clock mx-1" ></i>
                                    Price Alert
                                </label> */}

                <button
                  className="swap_currency_btn"
                  onClick={() => {
                    SwapCurrency();
                  }}
                >
                  <i className="fa fa-exchange" />
                </button>
              </div>
            </div>

            <TokenInput
              selectedToken={selectedToList}
              value={toInput}
              setValue={setToInput}
              setSelectedToken={setSelectedToList}
            />

            <div className="mt-3  slippage_section">
              <button
                className="btn slipage_btn"
                onClick={() => {
                  setSlippageaction(!slippageaction);
                }}
              >
                <label>Max Slippage: {selectedSlippage}</label>&nbsp;
                <i className="fa fa-caret-down"></i>
              </button>

              {slippageaction ? (
                <div className="d-flex slippage_options_section">
                  {["0.05", "0.1", "0.5", "1"].map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setSelectedSlippage(m);
                      }}
                      className={
                        selectedSlippage == m
                          ? "slippage_options slippage_active"
                          : "slippage_options"
                      }
                    >
                      <label>{m}%</label>
                    </button>
                  ))}

                  <div className="slippage_options d-flex align-items-center">
                    <input
                      onChange={(e) => {
                        setSelectedSlippage(e.target.value);
                      }}
                      type="number"
                      placeholder="Type"
                      max={100}
                      min={0}
                    />
                    <label>%</label>
                  </div>
                </div>
              ) : null}
            </div>

            {/* <div className='tab-divswap d-flex mt-3'>
                            <button className={name == 'Maximum Return' ? 'tab-swap active' : 'tab-swap'} onClick={() => setname('Maximum Return')}>Maximum Return</button>
                            <button className={name == 'Lowest Gas' ? 'tab-swap active' : 'tab-swap'} onClick={() => setname('Lowest Gas')}>Lowest Gas</button>
                        </div> */}

            <div>
            {address ? (
  <>
    {!isApproved ? (
      <button className="conbtn-swap" onClick={handleApproveClick}>
        Approve
      </button>
    ) : (
      <button
        className="conbtn-swap"
        onClick={handleSwapClick}
      >
        {selectedFromList?.tokenAddress || selectedToList?.tokenAddress ? "Swap" : "Wrap/Unwrap"}
      </button>
    )}
  </>
) : (
  <button className="conbtn-swap" onClick={() => open()}>
    Connect wallet
  </button>
)}


            </div>

            <div>
              <div className="px-3 more-info-section">
                <button
                  onClick={() => setMoreInfo(!MoreInfo)}
                  className="d-flex justify-content-between align-items-center more-info-btn pt-3"
                >
                  <h1 style={{ all: "unset" }}>MORE INFORMATION</h1>
                  <i className="fa fa-caret-down"></i>
                </button>
                {MoreInfo ? (
                  <>
                    <hr />
                    <div className="more_info p-3">
                      <div className="d-flex align-items-center justify-content-between">
                        <p>Minimum received</p>
                        <b>
                          {Number(toInput) -
                            (Number(selectedSlippage) / 100) * Number(toInput)}
                        </b>
                      </div>
                      <div className="d-flex align-items-center justify-content-between">
                        <p>Pooled Supply</p>
                        <b>
                          {totalSupplyLoading
                            ? "loading..."
                            : totalSupply
                            ? formatNumber(Number(formatEther(totalSupply)))
                            : 0}
                        </b>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
        <div>
          {/* {chainId === 8088 && <Chart />} */}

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
        </div>
      </div>
    </div>
  );
};

export default SwapContainer;
