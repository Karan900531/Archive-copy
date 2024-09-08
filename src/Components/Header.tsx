import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "react-bootstrap";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { sidebarstore, website, headerActive } from "./Action/action";
import { useSelector, useDispatch } from "react-redux";
import logo from "../Assets/logo.png";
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
import { fetchTradeData } from './FetchTrade'; // Ensure this path is correct
import menu from "../Assets/menu.png";
import bnbImg from "../Assets/bnb.png";
import website_logo from "../Assets/website_logo.png";
import protrack from "../Assets/pro-track.png";
import proassure from "../Assets/pro-assure.png";
import Eightbitchain from "../Assets/8bitchain.png";
import avalanche from "../Assets/avalanche.png";
import ethereum_header from "../Assets/ethereum_header.png";
import walletconnect from "../Assets/walletconnect.png";
import fox from "../Assets/fox.png";
import coin98 from "../Assets/coin98.png";
import brave from "../Assets/brave.png";
import coinbase from "../Assets/coinbase.jpg";
import trust from "../Assets/trust.png";
import track from "../Assets/pro-track.png";
import propad from "../Assets/propad1.png";
import probridge from "../Assets/probridge.png";
import bitscan from "../Assets/bitscan.png";
import progallery from "../Assets/progallery.png";
import { Web3Button } from "@web3modal/react";
import { useAccount, useBalance, useChainId, useSwitchNetwork } from "wagmi";
import { useUserStore } from "../store/userStore";
import axios from "axios";



interface PairData {
  pairAddress: string;

  baseToken: {
    symbol: string;
  };
  quoteToken: {
    symbol: string;
  };
  priceUsd: number;
  priceNative: number;

  volume: {
    h24: number;
  };
  priceChange: {
    h24: number;
  };
  // Add other properties based on the actual structure of your data
}
interface Trade {
  time: string;
  price: number;
  // Add other properties as per your data structure
}

const chainList = [
  // { image: ethereum_header, name: "Ethereum", chainId: 1 },
  { image: bnbImg, name: "BNB Chain", chainId: 56 },
  // { image: bnbImg, name: "BNB Chain Testnet", chainId: 97 },
  // { image: Eightbitchain, name: "8BitChain Testnet", chainId: 3124 },
  { image: Eightbitchain, name: "8BitChain", chainId: 8088 },

];

export default function Header() {
  const location = useLocation();
  const [DOAList, setDOAList] = useState(false);
  const [chainModal, setChainModal] = useState(false);
  const [walletModal, setWalletModal] = useState(false);
  // const [notification, setNotification] = useState(false);
  const [ROIModal, setROIModal] = useState(false);
  const navigation = useNavigate();
  const [actionlinks, setLinks] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const { switchNetwork } = useSwitchNetwork();
  const chainId = useChainId();
  const { address } = useAccount();
  const { data, isFetched } = useBalance({ address });
  const [latestPrice, setLatestPrice] = useState<number | null>(null);

  const selector = useSelector((state: any) => state.ModalReducer);
  const websiteselector = useSelector((state: any) => state.WebsiteStore);
  const ActiveStore = useSelector((state: any) => state.ActiveStore);
  const dispatch = useDispatch();
  const setBalance = useUserStore((store) => store.setBalance);
  const setIsFetched = useUserStore((store) => store.setIsFetched);

  const [pairData, setPairData] = useState<PairData | null>(null);

  useEffect(() => {
    const fetchPairData = async () => {
      try {
       
          const pairAddress = "0x9cc96215c993f9c8bf89d09b668041f301c5984f";
  
          const response = await axios.get(`https://openapi.dexview.com/latest/dex/pairs/bsc/${pairAddress}`);
          setPairData(response.data.pair);
        
      } catch (error) {
        console.error("Error fetching pair data:", error);
      }
    };
  
    fetchPairData();
  }, []);

  useEffect(() => {
    const getData = async () => {
        try {
            if (chainId === 56) {

              const pairAddress = "0x9cc96215c993f9c8bf89d09b668041f301c5984f";

              const response = await axios.get(`https://openapi.dexview.com/latest/dex/pairs/bsc/${pairAddress}`);
              setPairData(response.data.pair);
              setLatestPrice(response.data.pair?.priceUsd || null); // Ensure to pass number or null
              
            } else {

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
              const fetchNativePrice = async () => {
                const nativePriceRef = dataRef(database, "nativePrice");
                const snapshot = await get(nativePriceRef);
                if (snapshot.exists()) {
                  console.log("Updated nativePrice:", snapshot.val());
                  setLatestPrice(snapshot.val().price);
                } else {
                  console.log("No nativePrice data available");
                }
              };
            
              fetchNativePrice();

              
            
            }

        } catch (error) {
            console.error('Error fetching trade data:', error);
        }
    };

    getData();
    const interval = setInterval(getData, 60000); // Refresh data every minute (adjust interval as needed)

    return () => clearInterval(interval); // Cleanup interval on unmount
}, [chainId]);


  const currentChain = useMemo(() => {
    return chainList.find((f) => f.chainId === chainId);
  }, [chainId]);

  useEffect(() => {
    if (data) {
      setBalance(Number(data.formatted));
    }
  }, [data]);

  useEffect(() => {
    if (isFetched) {
      setIsFetched(true);
    }
  }, [isFetched]);

  return (
    <div>
      <div className="d-flex header justify-content-around align-items-center">
        <div className="px-3">
          <Link
            to="/"
            style={{ backgroundColor: "transparent" }}
            onClick={() => {
              dispatch(headerActive("/"));
            }}
          >
            <img src={logo} className="logo_img" alt="currency" />
          </Link>
        </div>

        <div className="website_menu">
          <div className="d-flex justify-content-between header_options">
            <div className="d-flex justify-content-between header_option">
              <label>
                <Link
                  to="/swap"
                  className={ActiveStore == "swap" ? "HeaderActive" : undefined}
                  onClick={() => {
                    dispatch(headerActive("swap"));
                  }}
                >
                  Swap
                </Link>
              </label>

              <label>
                <Link
                  to="/Pool"
                  className={ActiveStore == "Liquidity" ? "HeaderActive" : undefined}
                  onClick={() => {
                    dispatch(headerActive("Liquidity"));
                  }}
                >
                  Liquidity
                </Link>
              </label>

              <label>
                <Link
                  to="/Farm"
                  className={ActiveStore == "Farming" ? "HeaderActive" : undefined}
                  onClick={() => {
                    dispatch(headerActive("Farming"));
                  }}
                >
                  Farming
                </Link>
              </label>

              {/* <label>
                            <a target='_blank' href="https://explorer.finance/">
                                8Bit Chain Ecosystem
                            </a>
                        </label> */}
{/* 
              <label>
                <Link
                  to="/Staking"
                  className={ActiveStore == "Prostake" ? "HeaderActive" : undefined}
                  onClick={() => {
                    dispatch(headerActive("Prostake"));
                  }}
                >
                  Staking
                </Link>
              </label> */}

              {/* <label>
                <Link
                  to="/NFT"
                  className={ActiveStore == "NFT Staking" ? "HeaderActive" : undefined}
                  onClick={() => {
                    dispatch(headerActive("NFT Staking"));
                  }}
                >
                  NFT Staking
                </Link>
              </label> */}
            </div>
          </div>

          <div className="mx-2 d-flex justify-content-between align-items-center">
            <button
              className="btn chain_btn"
              onClick={() => {
                setChainModal(true);
              }}
            >
              <img src={currentChain?.image} alt="currency" />
              <label>{currentChain?.name} <span style={{color:'#ffba00',marginLeft:10,fontSize:15}}>( $ {latestPrice !== null ? latestPrice.toFixed(7) : 'N/A'} )</span> </label>
              <i className="fa fa-angle-down"></i>
            </button>
          </div>



     

          <div className="px-3">
            {/* <button
              className="btn connect_btn"
              onClick={() => {
                setWalletModal(true);
              }}
            >
              Connect Wallet
            </button> */}
            <Web3Button />
          </div>

          {/* <div
            id={actionlinks == true ? "overlay" : undefined}
            onClick={() => {
              setLinks(false);
              dispatch(website(!websiteselector));
            }}
          ></div> */}
          <div>
            <button
              className="btn action_links"
              onClick={() => {
                dispatch(website(!websiteselector));
                setLinks(!actionlinks);
              }}
            >
              <img src={menu} width={20} />
            </button>

            {websiteselector ? (
              <div className="Hover_list">
                <ul>
                  <li>
                    <a
                      href="https://8bitchain.finance/"
                      target="_blank"
                      onClick={() => {
                        setDOAList(false);
                      }}
                    >
                      <img src={website_logo} width={20} />
                      <label>Website</label>
                    </a>
                  </li>

                  <li>
                    <a
                      href="https://dapp.8bitchain.finance/"
                      target="_blank"
                      onClick={() => {
                        setDOAList(false);
                      }}
                    >
                      <img src={website_logo} width={20} />
                      <label>DAPP</label>
                    </a>
                  </li>

                  <li>
                    <a
                      href="https://Protrackers.finance"
                      target="_blank"
                      onClick={() => {
                        setDOAList(false);
                      }}
                    >
                      <img src={track} width={20} />
                      <label>ProTrackers</label>
                    </a>
                  </li>

                  <li>
                    <a
                      href="https://ProAssure.finance"
                      target="_blank"
                      onClick={() => {
                        setDOAList(false);
                      }}
                    >
                      <img src={proassure} width={20} />
                      <label>ProAssure</label>
                    </a>
                  </li>

                  <li>
                    <a
                      href="https://Progallery.finance"
                      target="_blank"
                      onClick={() => {
                        setDOAList(false);
                      }}
                    >
                      <img src={progallery} width={20} />
                      <label>ProGallery</label>
                    </a>
                  </li>

                  <li>
                    <a
                      href="https://propad.finance/"
                      target="_blank"
                      onClick={() => {
                        setDOAList(false);
                      }}
                    >
                      <img src={propad} width={20} />
                      <label>ProPad</label>
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://probridge.finance"
                      target="_blank"
                      onClick={() => {
                        setDOAList(false);
                      }}
                    >
                      <img src={probridge} width={20} />
                      <label>ProBridge</label>
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://8bitscan.com"
                      target="_blank"
                      onClick={() => {
                        setDOAList(false);
                      }}
                    >
                      <img src={bitscan} width={20} />
                      <label>8Bit Scan</label>
                    </a>
                  </li>

                  {/* <li>
                                            <button className='btn' onClick={() => { setROIModal(true); setDOAList(false) }}>
                                                ROI Calculator
                                            </button>
                                        </li> */}
                </ul>
              </div>
            ) : null}
          </div>

          {/* <div className='px-3'>
                        <button className='btn notification_btn' onClick={() => { navigation('/profile') }}>
                            <img src={require('../Assets/user.png')} width={30} alt="currency" />
                        </button>
                    </div> */}
        </div>

        <div className="mx-2  justify-content-between align-items-center mob-hide">
            <button
              className="btn chain_btn"
              
            >
              {/* <img src={currentChain?.image} alt="currency" /> */}
              <label><span style={{color:'#ffba00',fontSize:15}}> $ {latestPrice !== null ? latestPrice.toFixed(7) : 'N/A'} </span> </label>
              {/* <i className="fa fa-angle-down"></i> */}
            </button>
          </div>
        <div className="mobile_menu">
          <button
            className="menu_btn"
            onClick={() => {
              setMobileMenu(true);
            }}
          >
            <i className="fa fa-bars" aria-hidden="true"></i>
          </button>

          {mobileMenu ? (
            <>
              <div
                id={mobileMenu == true ? "overlay" : undefined}
                onClick={() => {
                  setMobileMenu(false);
                  dispatch(website(!websiteselector));
                }}
              ></div>

              <div className="menu_list">
                <div className="d-flex align-items-center">
                  <div className="menu_close">
                    <button
                      className="btn"
                      onClick={() => {
                        setMobileMenu(false);
                      }}
                    >
                      <i className="fa fa-times" style={{ color: "#fff" }} aria-hidden="true"></i>
                    </button>
                  </div>

                  <div className="mx-2 mt-1 d-flex justify-content-between align-items-center">
                    <button
                      className="btn chain_btn"
                      onClick={() => {
                        setChainModal(true);
                        setMobileMenu(false);
                      }}
                    >
                      <img src={currentChain?.image} alt="currency" />
                      <label>{currentChain?.name}</label>
                      <i className="fa fa-angle-down"></i>
                    </button>
                  </div>

           
                </div>

                <div className="mobile_menu_list mt-4">
                  <ul>
                    <li>
                      <Link
                        to="/swap"
                        onClick={() => {
                          dispatch(website(!websiteselector));
                          dispatch(headerActive("Swap"));
                          setMobileMenu(false);
                        }}
                      >
                        Swap
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/Pool"
                        onClick={() => {
                          dispatch(website(!websiteselector));
                          dispatch(headerActive("Liquidity"));
                          setMobileMenu(false);
                        }}
                      >
                        Liquidity
                      </Link>
                    </li>

                    <li>
                      <Link
                        to="/Farm"
                        onClick={() => {
                          dispatch(headerActive("Farming"));
                          setMobileMenu(false);
                        }}
                      >
                        Farming
                      </Link>
                    </li>

                    {/* <li>
                      <Link
                        to="/Staking"
                        onClick={() => {
                          dispatch(headerActive("Prostake"));
                          setMobileMenu(false);
                        }}
                      >
                        Staking
                      </Link>
                    </li> */}

                    {/* <li>
                      <Link
                        to="/NFT"
                        onClick={() => {
                          dispatch(headerActive("NFT Staking"));
                          setMobileMenu(false);
                        }}
                      >
                        NFT Staking
                      </Link>
                    </li> */}

                    <li>
                      <button
                        className="action_links"
                        onClick={() => {
                          dispatch(website(!websiteselector));
                        }}
                      >
                        {/* <img src={require('../Assets/thumbnails.png')} width={20} /> */}8Bit
                        Ecosystem
                      </button>
                      {websiteselector ? (
                        <div className="Hover_list">
                          <ul>
                            <li>
                              <a
                                href="https://8bitchain.finance/"
                                target="_blank"
                                onClick={() => {
                                  setDOAList(false);
                                }}
                              >
                                <img src={website_logo} width={20} />
                                <label>Website</label>
                              </a>
                            </li>

                            <li>
                              <a
                                href="https://dapp.8bitchain.finance/"
                                target="_blank"
                                onClick={() => {
                                  setDOAList(false);
                                }}
                              >
                                <img src={website_logo} width={20} />
                                <label>DAPP</label>
                              </a>
                            </li>

                            <li>
                              <a
                                href="https://Protrackers.finance"
                                target="_blank"
                                onClick={() => {
                                  setDOAList(false);
                                }}
                              >
                                <img src={track} width={20} />
                                <label>ProTracker</label>
                              </a>
                            </li>

                            <li>
                              <a
                                href="https://proassure.finance/"
                                target="_blank"
                                onClick={() => {
                                  setDOAList(false);
                                }}
                              >
                                <img src={proassure} width={20} />
                                <label>ProAssure</label>
                              </a>
                            </li>

                            <li>
                              <a
                                href="https://protrackers.finance/"
                                target="_blank"
                                onClick={() => {
                                  setDOAList(false);
                                }}
                              >
                                <img src={progallery} width={20} />
                                <label>ProGallery</label>
                              </a>
                            </li>

                            <li>
                              <a
                                href="https://propad.finance/"
                                target="_blank"
                                onClick={() => {
                                  setDOAList(false);
                                }}
                              >
                                <img src={propad} width={20} />
                                <label>ProPad</label>
                              </a>
                            </li>
                            <li>
                              <a
                                href="https://probridge.finance"
                                target="_blank"
                                onClick={() => {
                                  setDOAList(false);
                                }}
                              >
                                <img src={probridge} width={20} />
                                <label>ProBridge</label>
                              </a>
                            </li>
                            <li>
                              <a
                                href="https://8bitscan.com"
                                target="_blank"
                                onClick={() => {
                                  setDOAList(false);
                                }}
                              >
                                <img src={bitscan} width={20} />
                                <label>8Bit Scan</label>
                              </a>
                            </li>

                            {/* <li>
                                            <button className='btn' onClick={() => { setROIModal(true); setDOAList(false) }}>
                                                ROI Calculator
                                            </button>
                                        </li> */}
                          </ul>
                        </div>
                      ) : null}
                    </li>
                  </ul>
                </div>

                <div className="mx-2">
                  {/* <button
                    className="btn connect_btn"
                    onClick={() => {
                      setWalletModal(true);
                    }}
                  >
                    Connect Wallet
                  </button> */}
                  <Web3Button />
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>

      <Modal
        show={chainModal}
        onHide={() => {
          setChainModal(false);
        }}
        centered
      >
        <div className="modal-section p-3">
          <div className="d-flex justify-content-between">
            <div className="select_chain_head">
              <h3>Select a Chain</h3>
            </div>

            <button
              onClick={() => {
                setChainModal(false);
              }}
              className="btn"
              style={{ color: "#fff" }}
            >
              <i className="fa fa-times" aria-hidden="true"></i>
            </button>
          </div>

          <div className="chain_name_section d-flex justify-content-between px-3">
            {chainList.map((m) => (
              <div
                className="chain_names"
                key={m.name}
                onClick={() => {
                  if (switchNetwork) switchNetwork(m.chainId);
                  setChainModal(false);
                }}
              >
                <img src={m.image} width={20} alt="currency" />
                <label>{m.name}</label>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <Modal
        show={walletModal}
        onHide={() => {
          setWalletModal(false);
        }}
        centered
      >
        <div className="modal-section p-3">
          <div className="d-flex justify-content-between">
            <div className="select_chain_head">
              <h3>Connect Your Wallet</h3>
            </div>

            <button
              onClick={() => {
                setWalletModal(false);
              }}
              className="btn"
              style={{ color: "#fff" }}
            >
              <i className="fa fa-times" aria-hidden="true"></i>
            </button>
          </div>

          <div className="condition_section">
            <input type="checkbox" />
            <label>Accept ProDex Terms of Use and Privacy Policy. Last updated: 01 Aug 2023</label>
          </div>

          <div className="chain_name_section d-flex justify-content-between px-3">
            <button className="btn chain_names">
              <img src={fox} width={20} alt="currency" />
              <label>Metamask</label>
            </button>

            <button className="btn chain_names">
              <img src={walletconnect} width={20} alt="currency" />
              <label>Wallet Connect</label>
            </button>

            <button className="btn chain_names">
              <img src={brave} width={20} alt="currency" />
              <label>Brave Wallet</label>
            </button>

            <button className="btn chain_names">
              <img src={coin98} width={20} alt="currency" />
              <label>Coin98</label>
            </button>

            <button className="btn chain_names">
              <img src={coinbase} width={20} alt="currency" />
              <label>Coinbase</label>
            </button>

            <button className="btn chain_names">
              <img src={trust} width={20} alt="currency" />
              <label>Trust Wallet</label>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
