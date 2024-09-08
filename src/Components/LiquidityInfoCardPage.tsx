import React, { useState, useEffect } from "react";
import { erc20ABI, useChainId, useContractRead, useContractReads } from "wagmi";
import { pairABI } from "../utils/abis/pairABI";
import { factoryABI } from "../utils/abis/factoryABI";
import { FACTORY_ADDRESS } from "../utils/address";
import { formatUnits } from "ethers";
import { formatAddress, formatNumber } from "../utils/helpers";
import { zeroAddress } from "viem";
import Eightbitchain from "../Assets/8bitchain.png";
import empty from "../Assets/icons/empty.svg";
import usd from "../Assets/usd.png";
import vibe from "../Assets/vibe_coin.png";

import { getDatabase, ref as dataRef, get, child } from "firebase/database";
import { initializeApp } from "firebase/app";
import { IPairData } from "../constants/types";
import { WRAPPED_TOKEN_ADDRESS } from "../utils/address";
import { useNavigate } from "react-router-dom";

const TARGET_TOKEN_ADDRESS = "0x0cA45E0779FAE177F26f6abF459CF03d9B23D012";

interface Trade {
  time: string;
  price: number;
}

interface ILiquidityInfoCardProps {
  token0: string;
  token1: string;
}

const LiquidityInfoCard: React.FC<ILiquidityInfoCardProps> = ({
  token0,
  token1,
}) => {
  const chainId = useChainId();

  const { data: pair } = useContractRead({
    abi: factoryABI,
    address: FACTORY_ADDRESS[chainId],
    functionName: "getPair",
    args: [token0 as any, token1 as any],
  });

  const [copied, setCopied] = useState<{ [key: string]: boolean }>({
    token0: false,
    token1: false,
    pair: false,
  });

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied((prev) => ({ ...prev, [key]: true }));
        setTimeout(
          () => setCopied((prev) => ({ ...prev, [key]: false })),
          2000
        );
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
      {
        abi: erc20ABI,
        address: token0Address || (token0 as any),
        functionName: "totalSupply",
      },
      {
        abi: erc20ABI,
        address: token1Address || (token1 as any),
        functionName: "totalSupply",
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

  const [nativePrice, setNativePrice] = useState<number | null>(null);
  const [previousDayLastTrade, setPreviousDayLastTrade] =
    useState<Trade | null>(null);
  const [latestTrade, setLatestTrade] = useState<Trade | null>(null);
  const [priceChangePercent, setPriceChangePercent] = useState<string>("");
  const [currentDate, setCurrentDate] = useState<string>("");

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
  const database = getDatabase(app);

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

  useEffect(() => {
    fetchNativePrice();
  }, []);

  const fetchTradeData = async (pairAddress: string) => {
    try {
      const dbRef = dataRef(database);
      let trades: Trade[] = [];
      let previousDayLastTrade: Trade | null = null;

      if (pairAddress === "0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7") {
        const snapshot = await get(child(dbRef, `nativeTrades`));
        if (snapshot.exists()) {
          trades = Object.values(snapshot.val()) as Trade[];
        }
      } else if (pairAddress !== "0x0000000000000000000000000000000000000000") {
        const snapshot = await get(child(dbRef, `prices/${pairAddress}`));
        if (snapshot.exists()) {
          trades = Object.values(snapshot.val()) as Trade[];
        }
      }

      const today = new Date();
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth();
      const currentDay = today.getDate();

      const previousDayTrades = trades.filter((trade) => {
        const tradeDate = new Date(trade.time);
        return (
          tradeDate.getFullYear() === currentYear &&
          tradeDate.getMonth() === currentMonth &&
          tradeDate.getDate() === currentDay - 1
        );
      });

      if (previousDayTrades.length > 0) {
        previousDayLastTrade = previousDayTrades[previousDayTrades.length - 1];
      }

      const latestTrade = trades.length > 0 ? trades[trades.length - 1] : null;

      return { trades, previousDayLastTrade, latestTrade };
    } catch (error) {
      console.error("Error fetching data:", error);
      return { trades: [], previousDayLastTrade: null, latestTrade: null };
    }
  };

  const reserves = data?.[0]?.result || [0, 0];
  const decimals0 = Number(data?.[1].result || 18);
  const decimals1 = Number(data?.[2].result || 18);
  const reserve0 =
    token0Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase()
      ? reserves[0]
      : reserves[1];
  const reserve1 =
    token1Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase()
      ? reserves[1]
      : reserves[0];
  const targetReserve =
    token0Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase()
      ? reserve0
      : token1Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase()
      ? reserve1
      : 0;

  const reserveValueInNative = nativePrice
    ? Number(
        formatUnits(
          targetReserve?.toString() || "0",
          token0Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase()
            ? decimals0
            : decimals1
        )
      ) * nativePrice
    : 0;

  const tokenPriceRatio0 =
    Number(formatUnits(reserves[1], decimals0)) /
    Number(formatUnits(reserves[0], decimals1));
  const tokenPriceRatio1 =
    Number(formatUnits(reserves[0], decimals0)) /
    Number(formatUnits(reserves[1], decimals1));

  const getTokenImage = (token: string) => {
    if (WRAPPED_TOKEN_ADDRESS[chainId].toLowerCase() === token.toLowerCase()) {
      return Eightbitchain;
    }
    if (token.toLowerCase() === "0xad418b9a3d3d59cec5bb7737b89cc75dafa198e5") {
      return usd;
    }
    if (token.toLowerCase() === "0x7285352269a1efc07a0f4a8d6e7424ec4f3680c0") {
      return vibe;
    }
    return empty;
  };

  useEffect(() => {
    const getData = async () => {
      if (!pair) return;

      try {
        const { trades, previousDayLastTrade, latestTrade } =
          await fetchTradeData(pair as string);

        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();
        const currentDay = currentDate.getDate();
        setCurrentDate(currentDate.toLocaleDateString());

        const todayTrades = trades.filter((trade) => {
          const tradeDate = new Date(trade.time);
          return (
            tradeDate.getFullYear() === currentYear &&
            tradeDate.getMonth() === currentMonth &&
            tradeDate.getDate() === currentDay
          );
        });

        setPreviousDayLastTrade(previousDayLastTrade);
        setLatestTrade(latestTrade);

        if (previousDayLastTrade && latestTrade) {
          const priceChange =
            ((latestTrade.price - previousDayLastTrade.price) /
              previousDayLastTrade.price) *
            100;
          const formattedChange = priceChange.toFixed(2);
          setPriceChangePercent(formattedChange);
        } else {
          setPriceChangePercent("");
        }

        const formattedData = todayTrades.map((trade) => ({
          x: new Date(trade.time).toLocaleTimeString(),
          y: parseFloat(trade.price.toFixed(7)),
        }));

        if (previousDayLastTrade) {
          formattedData.push({
            x: new Date(previousDayLastTrade.time).toLocaleTimeString(),
            y: parseFloat(previousDayLastTrade.price.toFixed(7)),
          });
        }
      } catch (error) {
        console.error("Error fetching trade data:", error);
      }
    };

    getData();
    const interval = setInterval(getData, 60000); // Refresh data every minute

    return () => clearInterval(interval); // Cleanup interval on unmount
  }, [pair]);

  return (
    <div className="LiquidityInfoCardPage">
      <div className="d-flex flex-column ">
        <div className="spec-grid">
          <div>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ zIndex: 1 }}>
              <img src={getTokenImage(token0)} width={30} alt="Token0" />
            </div>
            <div style={{ marginLeft: -7, zIndex: 0 }}>
              <img src={getTokenImage(token1)} width={30} alt="Token1" />
            </div>
            <h3
              className="pt-2"
              style={{
                fontWeight: 700,
                color: "#eee",
                fontSize: 23,
                marginLeft: 10,
              }}
            >
              {tokenData?.[0].result} / {tokenData?.[1].result}
            </h3>
          </div>
          <div className="pricing-lp">
          <div className="d-flex align-items-center">
            <div style={{ zIndex: 0 }}>
              <img src={getTokenImage(token0)} width={23} alt="Token0" />
            </div>
            <h3
              className="pt-2"
              style={{
                color: "#eee",
                fontSize: 18,
                marginLeft: 4,
                marginTop: 4,
              }}
            >
              1 {tokenData?.[0]?.result} = {tokenPriceRatio0.toFixed(6)}{" "}
              {tokenData?.[1]?.result}
            </h3>
          </div>

          <div className="d-flex align-items-center ">
            <div style={{ zIndex: 0 }}>
              <img src={getTokenImage(token1)} width={23} alt="Token0" />
            </div>
            <h3
              className="pt-2"
              style={{
                color: "#eee",
                fontSize: 18,
                marginLeft: 4,
                marginTop: 4,
              }}
            >
              1 {tokenData?.[1]?.result} = {tokenPriceRatio1.toFixed(6)}{" "}
              {tokenData?.[0]?.result}
            </h3>
          </div>
 
{/*  
          {latestTrade && priceChangePercent !== '' && nativePrice !== null && (
  <div className="d-flex align-items-center">
    <h3
      className="pt-2"
      style={{ 
        color: "#eee",
        fontSize: 18,
        marginLeft: 4,
        marginTop: 4,
      }}
    >
      Marketcap = <strong>
        ${" "}
        {(
         ( parseFloat(latestTrade.price.toFixed(10)) * 
          nativePrice * 
          parseFloat((tokenData?.[3]?.result?.toString() ?? "0")))/10**18 // Convert bigint to string
        ).toFixed(10)}{" "}
        &nbsp;
      </strong>
    </h3>
  </div>
)} */}



        </div>
          </div>
          {latestTrade && priceChangePercent !== '' && pair === "0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7" && (
                <div style={{ marginLeft: 20, marginBottom: 10 }}>
                    <strong>$ {latestTrade.price.toFixed(7)} &nbsp;</strong> 
                    <span style={{ color: priceChangePercent.startsWith('-') ? '#ff0000' : '#008000' }}>
                        ({priceChangePercent}%)
                    </span>
                </div>
            )}
          {latestTrade &&
            priceChangePercent !== "" &&
            pair !== "0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7" &&
            nativePrice !== null && (
              <div
                style={{
                  marginLeft: 20,
                  marginBottom: 10,
                  fontSize: 18,
                }}
                className="texto"

              >
                <strong>
                  ${" "}
                  {(
                    parseFloat(latestTrade.price.toFixed(10)) * nativePrice
                  ).toFixed(10)}{" "}
                  &nbsp;
                </strong>
                <span
                  style={{
                    color: priceChangePercent.startsWith("-")
                      ? "#ff0000"
                      : "#008000",
                  }}
                >
                  ({priceChangePercent}%)
                </span>
                <br />
                <span style={{ textAlign: "right", fontSize: 15 }}>
                  NATIVE : {parseFloat(latestTrade.price.toFixed(10))}
                </span>
              </div>
            )}


{latestTrade &&
            priceChangePercent === "" &&
            pair !== "0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7" &&
            nativePrice !== null && (
              <div
                style={{
                  marginLeft: 20,
                  marginBottom: 10,
                  fontSize: 18,
                }}
                className="texto"
              >
                <strong>
                  ${" "}
                  {(
                    parseFloat(latestTrade.price.toFixed(10)) * nativePrice
                  ).toFixed(10)}{" "}
                  &nbsp;
                </strong>
                <span
                  style={{
                    color: priceChangePercent.startsWith("-")
                      ? "#ff0000"
                      : "#008000",
                  }}
                >
                  (0.00%)
                </span>
                <br />
                <span style={{ textAlign: "right", fontSize: 15 }}>
                  NATIVE : {parseFloat(latestTrade.price.toFixed(10))}
                </span>
              </div>
            )}

        </div>
      

        <div className="grid-token-lp">
          <div className="grid-token-lp-first-inner">
            <p
              style={{
                textAlign: "center",
                fontSize: 17,
                fontWeight: 700,
                color: "#eee",
                paddingBottom: 7,
              }}
            >
              Pair Details
            </p>
            <div>
              <div className="d-flex align-items-center justify-content-between">
                <span>TVL</span>
                <b>
                  {pair === zeroAddress
                    ? 0
                    : "$ " + formatNumber(reserveValueInNative)}
                </b>
              </div>
              <div className="d-flex align-items-center justify-content-between">
                <span>Address</span>
                <b>
                  <i
                    className={`fa-solid mx-2 ${
                      copied.pair ? "fa-check" : "fa-copy"
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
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
                  : formatNumber(
                      Number(formatUnits(data?.[3]?.result || "0", 18))
                    )}
              </div>
            </div>
          </div>

          <div className="grid-token-lp-first-inner">
            <p
              style={{
                textAlign: "center",
                fontSize: 17,
                fontWeight: 700,
                color: "#eee",
                paddingBottom: 7,
              }}
            >
              Tokens Locked
            </p>
            <div className="grid-token-lp-first">
              <div className="grid-token-lp-first-div">
                <div className="d-flex align-items-center justify-content-between">
                  <span>Token 1</span>
                  <b>{tokenData?.[0].result}</b>
                </div>
                <div className="d-flex align-items-center justify-content-between">
                  <span>Address</span>
                  <b>
                    <i
                      className={`fa-solid mx-2 ${
                        copied.token0 ? "fa-check" : "fa-copy"
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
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
              </div>

              <div className="grid-token-lp-second-div">
                <div className="d-flex align-items-center justify-content-between">
                  <span>Token</span>
                  <b>{tokenData?.[1].result}</b>
                </div>
                <div className="d-flex align-items-center justify-content-between">
                  <span>Address</span>
                  <b>
                    <i
                      className={`fa-solid mx-2 ${
                        copied.token1 ? "fa-check" : "fa-copy"
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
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
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiquidityInfoCard;
