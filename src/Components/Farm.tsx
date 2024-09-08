import React, { useEffect, useMemo, useState ,useCallback} from "react";
import { useNavigate, Link } from "react-router-dom";
import { Modal } from "react-bootstrap";
import PoolComponent from "./PoolComponent";
import Dropdown from "./Dropdown";
import Modalpage from "./Modapagel";
import tether from "../Assets/tether.png";
import eth from "../Assets/eth.png";
import usd from "../Assets/usd.png";

import bnb from "../Assets/bnb.png";
import Eightbitchain from "../Assets/8bitchain.png";
import { useAccount, useChainId } from "wagmi";
import Lpforms from "./IpForms";
import EthIcon from "../Assets/icons/eth.png";
import LayoutModule from "./Modals";
import StakeLpToken from "./IpForms/StakeLpToken";
import { useWeb3Modal } from "@web3modal/react";
import { erc20ABI, useNetwork, useSwitchNetwork } from "wagmi";
import Withdraw from "./IpForms/EthForm/Withdraw";
import { getBalance, getUserInfo, getUserReward as getuserRewarding } from "../utils/lpstaking";
import { withdraw } from "../utils/lpstaking";

import {
  claimRewards,
  getApy,
  getStakedAmount,
  getTokenHolders,
  getTokenStaked,
  getEarnedReward,
  getUserReward,
  stakeToken,
  getTimeRemainingForUnstake,
  unStakeToken,
  getUserTradeHistory,
  getWithdrawableBalance,
} from "../utils/method";

export default function Farm() {
  const [pooltabs, setPoolTabs] = useState("All");
  const [poolView, setPoolView] = useState("Grid");
  const [chainModal, setChainModal] = useState(false);
  const [filter1, setFilter1] = useState("Active");
  const [filter2, setFilter2] = useState("All");
  const [View, setView] = useState("");
  const [ROIModal, setROIModal] = useState(false);
  const [amount, setAmount] = useState("");
  const [amountU, setAmountU] = useState("");
  const { address } = useAccount();
  const chain = useChainId();
  const [stakedAmount, setStakedAmount] = useState(0);
  const [rewardAmount, setRewardAmount] = useState(0.0);
  const [withdrawlbal, setWithdraw] = useState(0);
  const [minunstake, setMinunstake] = useState(0);

  const [balance, setBalance] = useState(0);
  const [totalStaked, setTotalStaked] = useState(0);
  const [apy, setApy] = useState(0);
  const [totalTokenHolders, setTotalTokenHolders] = useState(0);
  const [rewardLeft, setRewardLeft] = useState(0);
  const [earned, setEarned] = useState(0);
  const [active, setIsActive] = useState(false);
  const [userInfo, setUserInfo] = useState("0");
  const [userRewarding, setUserRewarding] = useState("0");

  const chainId = useChainId();
  const { switchNetwork } = useSwitchNetwork();
  const { chains } = useNetwork();
  const { open } = useWeb3Modal();

  const [loading, setLoading] = useState(false);


  const items = [
    // { image: ethereum_header, name: "Ethereum", chainId: 1 },
    { image: bnb, opName: "BNB", chainId: 56,lp:'CAKE',pair:'https://bscscan.com/address/0x9CC96215C993f9c8BF89D09B668041f301c5984F',contract:'https://bscscan.com/address/0x3d5c265fc568e141c895523f6ae741b04b32a3c9',add:'https://pancakeswap.finance/v2/add/BNB/0xb7Ae4eA886fAcE39D47a47f46D6AfAbcaAd5AF6E' },
    // { image: bnbImg, name: "BNB Chain Testnet", chainId: 97 },
    // { image: Eightbitchain, name: "8BitChain Testnet", chainId: 3124 },
    { image: usd, opName: "8bitUSD", chainId: 8088,lp:'8BIT',pair:'https://8bitscan.com/address/0xCa63D9144b4B66513298DE7b80Ff897ff4ca25C7',contract:'https://8bitscan.com/address/0xE4F6e35BA744f32Fe235d186cae252599Bbcf136',add:'https://prodex.finance/add?token0=0x0ca45e0779fae177f26f6abf459cf03d9b23d012&token1=0xad418b9a3d3d59cec5bb7737b89cc75dafa198e5' },
  
  ];

  
  const currentChain = useMemo(() => {
    return items.find((f) => f.chainId === chainId);
  }, [chainId]);

  const handleWithdraw = async () => {
    try {
      if (!address) return;

      setLoading(true);
      await withdraw(address, chainId, userInfo);

      window.location.reload();
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const handleGetData = useCallback(async () => {
    if (!address) return;

    try {
      setUserInfo(await getUserInfo(address, chainId));
      setUserRewarding(await getuserRewarding(address, chainId));

      setBalance(await getBalance(address, chainId));
    } catch (error) {
      console.log(error);
    }
  }, [address, chainId]);

  useEffect(() => {
    handleGetData();
  }, [handleGetData]);

  const handleOpenToggle = () => {
    setIsActive(true);
  };

  const handleCloseToggle = () => {
    setIsActive(false);
  };

  const [isBelowMinStake, setIsBelowMinStake] = useState(false);
  const [tradeHistory, setTradeHistory] = useState<
    { actionType: any; amount: any; timestamp: any }[]
  >([]);

  // Function to fetch user trade history
  const fetchUserTradeHistory = useCallback(async () => {
    try {
      if (!address || !chain) return;
      const history = await getUserTradeHistory(address, chain);
      console.log("History fetched:", history); // Add this line for debugging
      setTradeHistory(history);
    } catch (error) {
      console.log(error);
    }
  }, [address, chain]);
  useEffect(() => {
    fetchUserTradeHistory();
  }, [fetchUserTradeHistory]);

  // Function to calculate time remaining and update state
  const [initialTime] = useState(Date.now());
  const [timeRemaining, setTimeRemaining] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (minunstake > 0) {
        setMinunstake((prevTime) => prevTime - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [minunstake]);

  // Convert time remaining to hours, minutes, seconds format
  const formatTime = (timeInSeconds) => {
    const hours = Math.floor(timeInSeconds / 3600);
    const minutes = Math.floor((timeInSeconds % 3600) / 60);
    const seconds = timeInSeconds % 60;

    // Function to pad single digit numbers with leading zero
    const padZero = (num) => {
      return num < 10 ? "0" + num : num;
    };

    return {
      hours: padZero(hours),
      minutes: padZero(minutes),
      seconds: padZero(seconds),
    };
  };

  const { hours, minutes, seconds } = formatTime(minunstake);

  const handleGetContractData = useCallback(async () => {
    try {
      setTotalTokenHolders(await getTokenHolders(chain));
      setTotalStaked(await getTokenStaked(chain));
      setApy(await getApy(chain));
    } catch (error) {
      console.log(error);
    }
  }, [chain]);

  useEffect(() => {
    handleGetContractData();
  }, [handleGetContractData]);

  const navigate = useNavigate();
  useEffect(() => {
    console.log(View);
  }, [View]);
  const listdeposit = ["AVG ARP", "AVG ARP", "Staked TVL", "Staked TVL"];

  return (
    <div className="mt-3 px-3">
      <div className="d-flex justify-content-between" style={{ margin: "20px 0" }}>
        <div>
          <div className="d-flex justify-content-between pool_options">
            <div className="d-flex justify-content-between pools_btns">
              <div className="highlight">
                <h2 style={{ color: "#ffba00" }}>Farming</h2>
              </div>
            </div>
          </div>

          <div className=" mt-0" style={{ color: "#cccccc", fontSize: 15 }}>
            Add liquidity to our Pools and earn trading fees automatically.
          </div>
        </div>

        {/* <div className="griding">
          <div className="mt-3 mb-4">
            <div>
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
                  <g clipPath="url(#clip0_1061_37525)">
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
          </div>
        </div> */}
      </div>
      {poolView === "Grid" ? (
        <div className="pool_list_section ">
          <div className="pool_box">
            <div className="d-flex justify-content-between">
              <div className="d-flex">
                <div>
                  <img src={currentChain?.image} width={25} />
                </div>
                <div style={{ marginLeft: -8 }}>
                  <img src={Eightbitchain} width={25} />
                </div>

                <div>
                  <label className="conins_name_label">{currentChain?.opName} - w8BIt</label>

                  <label className="fees_label">10X</label>
                </div>
              </div>

              <div>
                {/* <button className="btn options_btn">
                  <i className="fa-solid fa-copy"></i>
                </button> */}

                {/* <button
                  className="btn options_btn"
                  onClick={() => {
                    setROIModal(true);
                  }}
                >
                  <i className="fa fa-ellipsis-h"></i>
                </button> */}
              </div>
            </div>

            <div>
              <div className="highlight">
                <label className="avg_pool highlight__text">Average APR</label>

                {/* <span
                  className="highlight__tooltip"
                  style={{ left: "23vw", width: "37vw", top: "0" }}
                >
                  <label className="ARP_txt">
                    Pool ARP:<b> 85.09%</b>
                  </label>

                  <hr />

                  <i>
                    Estimated return from trading fees if you participate in the
                    pool
                  </i>
                </span> */}
              </div>

              <div>
                <label className="pool_percentage" style={{ marginTop: -5, marginBottom: 10 }}>
                  5.560075 %
                </label>
              </div>

              <div className="d-flex justify-content-between">
                <div className="d-flex flex-column price_section">
                  {/* <label>EARN</label> */}

                  {/* <label>{new Intl.NumberFormat("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 4,
              }).format(totalStaked)}{" "}
              w8Bit</label> */}
                </div>

                <div className="d-flex flex-column price_section">
                  <label style={{ textAlign: "right" }}>Earn</label>

                  <label style={{ textAlign: "right" }}>w8Bit + Fees</label>
                </div>
              </div>

              <Withdraw userInfo={userRewarding} />

              <div className="d-flex justify-content-between">
                <div className="d-flex flex-column price_section">
                  <label>
                    <span style={{ color: "#ffba00" }}>{currentChain?.opName} - w8Bit</span> Staked
                  </label>

                  <label style={{ fontSize: 20 }}>
                    {userInfo
                      ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(
                          Number(userInfo)
                        )
                      : 0}{" "}
                    {currentChain?.lp}-LP
                  </label>
                </div>
              </div>

              <div className="mt-3 farmgridbut">
                <div className="switch-btn">
                  <button
                    disabled={loading || Number(userInfo) === 0}
                    onClick={() => handleWithdraw()}
                  >
                    <i className="fa fa-minus" style={{ marginRight: 3, fontSize: 13 }}></i>
                    {loading ? "Withdrawing.." : "Withdraw"}
                  </button>
                </div>
                <div className="switch-btn">
                  <button onClick={handleOpenToggle}>
                    {" "}
                    <i className="fa fa-plus" style={{ marginRight: 0, fontSize: 13 }}></i> Deposit
                  </button>
                </div>
              </div>

              <div className="mt-3 farmgridbut">
                <div className="switch-btn"></div>
                <div className="switch-btn">
                  <p style={{ textAlign: "right" }}>
                    {" "}
                    <a
                      href={currentChain?.pair}
                      className="link"
                    >
                      Pair Info <i className="fa fa-external-link"></i>
                    </a>
                  </p>

                  <p style={{ textAlign: "right" }}>
                    {" "}
                    <a
                      href={currentChain?.contract}
                      className="link"
                    >
                      View Contract <i className="fa fa-external-link"></i>
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            {active && (
              <LayoutModule handleToggle={handleOpenToggle} className="layout-module">
                <StakeLpToken onClose={handleCloseToggle} balance={balance} userInfo={userInfo} />
              </LayoutModule>
            )}
          </div>
        </div>
      ) : (
        <table className="farm_table_view">
          <thead>
            <tr>
              <th>Staking</th>

              <th>Total Staked</th>

              <th>APY</th>

              <th>Total Stakers</th>

              <th>Early Unstake</th>

              <th>Locking</th>

              <th></th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td>
                <div className="d-flex flex-column">
                  <div className="d-flex">
                    <div>
                      <img src={Eightbitchain} width={35} />
                    </div>

                    <div>
                      <label className="conins_name_label">Exclusive Staking</label>

                      <label className="fees_label">30 Days</label>
                    </div>
                  </div>
                </div>
              </td>

              <td>
                {new Intl.NumberFormat("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 4,
                }).format(totalStaked)}{" "}
                w8Bit
              </td>

              <td style={{ color: "#ffba00" }}>{apy} %</td>

              <td>
                {new Intl.NumberFormat("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 4,
                }).format(totalTokenHolders)}{" "}
              </td>

              <td>No</td>

              <td>30 Days</td>

              <td>
                <div className="farm_table_action_btn">
                  <button
                    onClick={() => {
                      navigate("/Staking/One");
                    }}
                  >
                    <i className="fa fa-eye" aria-hidden="true"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      )}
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

          <div className="mt-4 chain_list_section">
            <span className="chain_select">
              <img src={eth} width={20} />
              ETH
            </span>

            <span className="chain_select">
              <img src={Eightbitchain} width={20} />
              w8Bit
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
