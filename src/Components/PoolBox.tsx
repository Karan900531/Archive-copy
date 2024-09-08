import React, { useState, useEffect } from "react";
import { erc20ABI, useChainId, useContractRead, useContractReads } from "wagmi";
import { formatUnits } from "ethers";
import { getDatabase, ref as dataRef, get } from 'firebase/database';
import { initializeApp } from 'firebase/app';

import Eightbitchain from "../Assets/8bitchain.png";
import empty from "../Assets/icons/empty.svg";
import usd from "../Assets/usd.png";
import vibe from "../Assets/vibe_coin.png";

import { IPairData } from "../constants/types";
import { WRAPPED_TOKEN_ADDRESS } from "../utils/address";
import { useNavigate } from "react-router-dom";
import { zeroAddress } from "viem";
import { pairABI } from "../utils/abis/pairABI";
import { formatNumber } from "../utils/helpers";

const TARGET_TOKEN_ADDRESS = "0x0cA45E0779FAE177F26f6abF459CF03d9B23D012";

interface IPoolBoxProps extends IPairData {}

const PoolBox: React.FC<IPoolBoxProps> = ({
  token0,
  token1,
  pair,
  token0Symbol,
  token1Symbol,
  totalSupply,
  balance,
  address: userAddress,
}) => {
  const chainId = useChainId();
  const navigate = useNavigate();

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

  const [copied, setCopied] = useState(false);
  const [nativePrice, setNativePrice] = useState<number | null>(null);

  const shortenAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const firebaseConfig = {
    apiKey: 'AIzaSyBB58xp4eCEEZQBpl4MxTFy6neYRi3u08E',
    authDomain: 'trade-72ac8.firebaseapp.com',
    databaseURL: 'https://trade-72ac8-default-rtdb.firebaseio.com',
    projectId: 'trade-72ac8',
    storageBucket: 'trade-72ac8.appspot.com',
    messagingSenderId: '551388964718',
    appId: '1:551388964718:web:34cc942c546d24c669837f',
    measurementId: 'G-T79ZTREVMW'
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

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000); // Reset after 2 seconds
      },
      (err) => {
        console.error("Failed to copy text: ", err);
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

  const reserves = data?.[0]?.result || [0, 0];
  const decimals0 = Number(data?.[1].result || 18);
  const decimals1 = Number(data?.[2].result || 18);
  const reserve0 = token0Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase() ? reserves[0] : reserves[1];
  const reserve1 = token1Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase() ? reserves[1] : reserves[0];
  const targetReserve = token0Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase() ? reserve0 : token1Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase() ? reserve1 : 0;

  // Calculate the value of the reserve in native currency
  const reserveValueInNative = nativePrice ? (Number(formatUnits(targetReserve?.toString() || "0", token0Address?.toLowerCase() === TARGET_TOKEN_ADDRESS.toLowerCase() ? decimals0 : decimals1)) * nativePrice) : 0;

  return (
    <div
      className="pool_box"
      style={{ cursor: "pointer" }}
      onClick={() => navigate(`/add?token0=${token0.toLowerCase()}&token1=${token1.toLowerCase()}`)}
    >
      <div className="d-flex justify-content-between">
        <div className="d-flex">
          <div style={{ zIndex: 1 }}>
            <img src={getTokenImage(token0)} width={20} alt="Token0" />
          </div>
          <div style={{ marginLeft: -7, zIndex: 0 }}>
            <img src={getTokenImage(token1)} width={20} alt="Token1" />
          </div>

          <div>
            <label className="conins_name_label" style={{ textTransform: "uppercase" }}>
              {token0Symbol?.toLowerCase() === "w8bit" ? "8Bit" : token0Symbol} -{" "}
              {token1Symbol?.toLowerCase() === "w8bit" ? "8Bit" : token1Symbol}
            </label>

            <label className="fees_label">Fee 2%</label>
          </div>
        </div>

        <div>
          <a href={`https://8bitscan.com/address/${pair}`} style={{color:'#ccc',textDecoration:'none',background:'transparent'}}>   <i
                className={`fa-solid mx-2 ${copied ? "fa-globe" : "fa-globe"}`}
             
              ></i> </a>
     
        <i
        style={{color:'#ccc',textDecoration:'none'}}
                className={`fa-solid mx-2 ${copied ? "fa-check" : "fa-copy"}`}
                onClick={(e) => {
                  e.stopPropagation(); // Prevent triggering the row click
                  copyToClipboard(pair);
                }}
              ></i>        </div>
      </div>

      <div>
        <div className="d-flex justify-content-between mt-4">
          <div className="d-flex flex-column price_section">
            <label className="mb-2">TVL</label>
            <div>
              {pair === zeroAddress
                ? 0
                : '$ ' +formatNumber(reserveValueInNative)} 
          
            </div>
          </div>

          <div className="d-flex flex-column price_section">
            <label className="mb-2">Fee (24H)</label>
            <label>2%</label>
          </div>
        </div>

        <hr style={{ color: "#fff" }} />

        <div className="d-flex justify-content-between mt-4">
          <div className="d-flex flex-column price_section">
            <label className="mb-2">Pooled Supply</label>
            <label>
              {new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(
                Number(totalSupply)
              )}
            </label>
          </div>

          <div className="d-flex flex-column price_section">
            <label className="mb-2">My Liquidity</label>
            <label>
              {userAddress === zeroAddress
                ? "-"
                : new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(
                    Number(balance)
                  )}
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PoolBox;
