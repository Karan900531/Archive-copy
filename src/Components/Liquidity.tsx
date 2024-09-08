import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Modal } from "react-bootstrap";
import axios from "axios";
import lodash from "lodash";
import { useAccount, useChainId, useContractRead, useQuery } from "wagmi";
import { zeroAddress } from "viem";
import Pagination from "@mui/material/Pagination";

import Dropdown from "./Dropdown";
import FarmingPool from "./FarmingPool";
import eth from "../Assets/eth.png";
import bnb from "../Assets/bnb.png";
import tether from "../Assets/tether.png";
import Eightbitchain from "../Assets/8bitchain.png";
import pool_logo from "../Assets/pool_logo.png";
import { ILogsData } from "../constants/logTypes";
import { IPairData, IPool } from "../constants/types";
import { getAllPairs, getPairInfo } from "../utils/liquidity";
import { factoryABI } from "../utils/abis/factoryABI";
import { FACTORY_ADDRESS } from "../utils/address";

export default function Liquidity() {
  const [pooltabs, setPoolTabs] = useState("All");
  const [poolView, setPoolView] = useState<"Grid" | "List">("Grid");
  const [chainModal, setChainModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter1, setFilter1] = useState("Active");
  const [pairsData, setPairsData] = useState<IPairData[]>([]);
  const { address } = useAccount();
  const [searchInput, setSearchInput] = useState("");
  const navigate = useNavigate();
  const chainId = useChainId();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const handleChange = (event: React.ChangeEvent<unknown>, value: number) => {
    setCurrentPage(value);
  };

  const { data: allPairsLength } = useContractRead({
    abi: factoryABI,
    address: FACTORY_ADDRESS[chainId],
    functionName: "allPairsLength",
    chainId,
  });

  const handleGetPairs = useCallback(async () => {
    if (!allPairsLength) {
      setPairsData([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const totalPairs = await getAllPairs(
      chainId,
      Number(allPairsLength.toString()),
      currentPage,
      pageSize
    );

    const alteredData = await Promise.all(
      totalPairs.map(async (m) => {
        const pairInfo = await getPairInfo(
          m.token0,
          m.token1,
          m.pair,
          (address as any) || zeroAddress
        );
        return { ...m, ...pairInfo };
      })
    );

    setPairsData(alteredData);
    setLoading(false);
  }, [allPairsLength, address, chainId, currentPage, pageSize]);

  useEffect(() => {
    handleGetPairs();
  }, [handleGetPairs]);

  const filteredPairsData = useMemo(() => {
    let data = pairsData;
    if (filter1 === "My Farms") {
      data = pairsData.filter((f) => f.address !== zeroAddress && f.balance > 0);
    }
    if (searchInput) {
      return data.filter((pair) => {
        const searchInputLowerCase = searchInput.toLowerCase(); // Assuming searchInput is the variable holding the search input value
        const token0SymbolLowerCase = pair.token0Symbol.toLowerCase();
        const token1SymbolLowerCase = pair.token1Symbol.toLowerCase();
        const pairAddressLowerCase = pair.pair.toLowerCase();

        // Check if any of the properties contain the search input
        return (
          token0SymbolLowerCase.includes(searchInputLowerCase) ||
          token1SymbolLowerCase.includes(searchInputLowerCase) ||
          pairAddressLowerCase.includes(searchInputLowerCase)
        );
      });
    }

    return data;
  }, [pairsData, searchInput, filter1]);



const renderListInclusivePools = () => {
  if (chainId === 3124 || chainId === 8088 ) {
      return (
          <>
         <div className="mt-3">
        {loading ? (
          <div
            className="d-flex justify-content-center align-items-center text-center"
            style={{ minHeight: "400px" }}
          >
            <p> Loading...</p>
          </div>
        ) : (
          <FarmingPool poolView={poolView} pools={filteredPairsData} />
        )}
      </div>
      {allPairsLength ? (
        <div className="d-flex justify-content-center mt-3">
          <Pagination
            color="primary"
            count={Math.ceil(Number(allPairsLength.toString()) / pageSize)}
            page={currentPage}
            onChange={handleChange}
          />
        </div>
      ) : null}
          </>
      );
  }
  return null;
};



const InclusivePools = () => {
  if (chainId !== 3124 && chainId !== 8088 ) {
      return (
          <>
         <div className="mt-3" style={{textAlign:'center',paddingTop:50}}>
       No Pools Found
      </div>
      
          </>
      );
  }
  return null;
};

  const listdeposit = ["AVG ARP", "AVG ARP", "Staked TVL", "Staked TVL"];
  return (
    <div className="mt-3 px-3" style={{minHeight:'100vh'}}>
      <div className="d-flex justify-content-between pool_options">
        <div className="d-flex justify-content-between pools_btns">
          <div className="highlight">
            <button className="d-flex align-items-center justify-content-between active_pool highlight__text">
              Liquidity
            </button>
          </div>
        </div>
      </div>
      <div className="liquidity_tips mt-3">
        Add liquidity to our Pools and earn trading fees automatically.
      </div>
      <div className="d-flex mt-3">
        <div className="currency_tabs mx-3" style={{ border: "1px solid", width: "fit-content" }}>
          <button
            className={filter1 == "Active" ? "currency_tabs_active" : undefined}
            onClick={() => {
              setFilter1("Active");
            }}
          >
            <label>Active</label>
          </button>

          {/* <button
            className={filter1 == "Ended" ? "currency_tabs_active" : undefined}
            onClick={() => {
              setFilter1("Ended");
            }}
          >
            <label>Ended</label>
          </button> */}

          <button
            className={filter1 == "My Farms" ? "currency_tabs_active" : undefined}
            onClick={() => {
              setFilter1("My Farms");
            }}
          >
            <label>My Liquidity</label>
          </button>
        </div>
      </div>
      <div className="mt-3">
        <div className="d-flex justify-content-between align-items-center liq_filter">
          <div className="d-flex align-items-center">
            <div className="View_div">
              <button
                className={
                  poolView === "List" ? "btn pool_view_btn active_pool_view" : "btn pool_view_btn"
                }
                onClick={() => {
                  setPoolView("List");
                }}
              >
                <i className="fa fa-list"></i>
              </button>

              <button
                className={
                  poolView === "Grid" ? "btn pool_view_btn active_pool_view" : "btn pool_view_btn"
                }
                onClick={() => {
                  setPoolView("Grid");
                }}
              >
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 28 28"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g clip-path="url(#clip0_1061_37525)">
                    <path
                      d="M17.115 7.00004V12.25C17.115 12.8917 16.59 13.4167 15.9483 13.4167H12.0633C11.4217 13.4167 10.8967 12.8917 10.8967 12.25V7.00004C10.8967 6.35837 11.4217 5.83337 12.0633 5.83337H15.9483C16.59 5.83337 17.115 6.35837 17.115 7.00004ZM19.4483 13.4167H23.3333C23.975 13.4167 24.5 12.8917 24.5 12.25V7.00004C24.5 6.35837 23.975 5.83337 23.3333 5.83337H19.4483C18.8067 5.83337 18.2817 6.35837 18.2817 7.00004V12.25C18.2817 12.8917 18.795 13.4167 19.4483 13.4167ZM17.115 21V15.75C17.115 15.1084 16.59 14.5834 15.9483 14.5834H12.0633C11.4217 14.5834 10.8967 15.1084 10.8967 15.75V21C10.8967 21.6417 11.4217 22.1667 12.0633 22.1667H15.9483C16.59 22.1667 17.115 21.6417 17.115 21ZM18.2817 15.75V21C18.2817 21.6417 18.8067 22.1667 19.4483 22.1667H23.3333C23.975 22.1667 24.5 21.6417 24.5 21V15.75C24.5 15.1084 23.975 14.5834 23.3333 14.5834H19.4483C18.795 14.5834 18.2817 15.1084 18.2817 15.75ZM8.55167 14.5834H4.66667C4.025 14.5834 3.5 15.1084 3.5 15.75V21C3.5 21.6417 4.025 22.1667 4.66667 22.1667H8.55167C9.19333 22.1667 9.71833 21.6417 9.71833 21V15.75C9.71833 15.1084 9.205 14.5834 8.55167 14.5834ZM9.71833 12.25V7.00004C9.71833 6.35837 9.19333 5.83337 8.55167 5.83337H4.66667C4.025 5.83337 3.5 6.35837 3.5 7.00004V12.25C3.5 12.8917 4.025 13.4167 4.66667 13.4167H8.55167C9.205 13.4167 9.71833 12.8917 9.71833 12.25Z"
                      fill="currentColor"
                    ></path>
                  </g>
                  <defs>
                    <clipPath id="clip0_1061_37525">
                      <rect width="28" height="28" fill="white"></rect>
                    </clipPath>
                  </defs>
                </svg>
              </button>
            </div>

            {/* <Dropdown name={"Deposit"} list={listdeposit} /> */}
            {/* 
            <div style={{ color: "#fff" }} className="d-flex align-items-center">
              <button
                className="select_btns d-flex align-items-center "
                onClick={() => {
                  setChainModal(true);
                }}
              >
                <label>
                  <img src={bnb} className="mx-2" width={20} />
                  BNB
                </label>

                <label className="mx-2">
                  {chainModal ? (
                    <i className="fa fa-angle-up"></i>
                  ) : (
                    <i className="fa fa-angle-down"></i>
                  )}
                </label>
              </button>
              -
              <button
                className="select_btns d-flex align-items-center"
                onClick={() => {
                  setChainModal(true);
                }}
              >
                <label>
                  <img src={Eightbitchain} className="mx-2" width={25} />
                  w8Bit
                </label>

                <label className="mx-2">
                  {chainModal ? (
                    <i className="fa fa-angle-up"></i>
                  ) : (
                    <i className="fa fa-angle-down"></i>
                  )}
                </label>
              </button>
            </div> */}
          </div>

          <div className="liq_pool_search">
            <div className="pool_search">
              <input
                type="text"
                placeholder="Search by Token Name"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <i className="fa fa-search"></i>
            </div>

            <button
              className="create_btn"
              onClick={() => {
                navigate("/add");
              }}
            >
              <i className="fa fa-plus"></i>
              Add Liquidity
            </button>
          </div>
        </div>
      </div>
      

      {renderListInclusivePools()}
      {InclusivePools()}
      {/* {allPairsLength?.toString() && (
        <div className="d-flex align-items-center justify-content-center gap-2 mt-3">
          {Array.from({ length: Math.ceil(Number(allPairsLength.toString()) / pageSize) }).map(
            (_, i) => (
              <button
                className={currentPage === i + 1 ? "pagination-btn active" : "pagination-btn"}
                onClick={() => setCurrentPage(i + 1)}
                key={i}
              >
                {i + 1}
              </button>
            )
          )}
        </div>
      )} */}
      <Modal
        show={chainModal}
        onHide={() => {
          setChainModal(false);
        }}
        centered
      >
        <div className="modal-section p-3">
          <div className="d-flex justify-content-between">
            <div className="d-flex flex-column">
              <label>
                <h3 style={{ color: "#fff" }}>Select a token</h3>
              </label>

              <label>You can search and select any token by Name, CA, Symbol at ProDex</label>
            </div>

            <div>
              <button
                className="btn"
                onClick={() => {
                  setChainModal(false);
                }}
              >
                <i className="fa fa-times" style={{ color: "#fff" }} aria-hidden="true"></i>
              </button>
            </div>
          </div>
          <div className="modal_search">
            <input type="text" placeholder="search by token name or address" />
            <i className="fa fa-search" aria-hidden="true"></i>
          </div>
          <div className="mt-4 d-flex">
            <span className="chain_select">
              <img src={eth} width={20} />
              ETH
            </span>

            <span className="chain_select">
              <img src={bnb} width={20} />
              BNB
            </span>

            <span className="chain_select">
              <img src={pool_logo} width={20} />
              w8Bit
            </span>

            <span className="chain_select">
              <img src={tether} width={20} />
              USDT
            </span>
          </div>

          <div className="mt-3">
            <div className="modal_tabs">
              <button className="btn active_modal_tabs">All</button>

              <button className="btn">Imported</button>
            </div>
          </div>

          <div className="text-center mt-3 imported_tokens">
            <label>No results found.</label>
          </div>
        </div>
      </Modal>
    </div>
  );
}
